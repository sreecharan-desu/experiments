from datetime import date, timedelta


def _vehicle(client, h, reg="KA01AB1234", max_load=1000):
    res = client.post(
        "/api/vehicles",
        headers=h,
        json={"registration_number": reg, "name": "Truck", "max_load_kg": max_load},
    )
    assert res.status_code == 200, res.text
    return res.json()


def _driver(client, h, license_no="DL-1", expiry=None):
    expiry = expiry or (date.today() + timedelta(days=365))
    res = client.post(
        "/api/drivers",
        headers=h,
        json={"name": "Dana", "license_number": license_no, "license_expiry": expiry.isoformat()},
    )
    assert res.status_code == 200, res.text
    return res.json()


def _trip(client, h, vehicle, driver, cargo=500):
    return client.post(
        "/api/trips",
        headers=h,
        json={
            "source": "A",
            "destination": "B",
            "vehicle_id": vehicle["id"],
            "driver_id": driver["id"],
            "cargo_weight": cargo,
            "planned_distance": 100,
        },
    )


def test_endpoints_require_auth(client):
    for path in ("/api/vehicles", "/api/drivers", "/api/trips"):
        assert client.get(path).status_code == 401


def test_vehicle_registration_normalized_and_unique(client, auth):
    h = auth()
    v = _vehicle(client, h, reg="ka01ab1234")
    assert v["registration_number"] == "KA01AB1234"
    dup = client.post(
        "/api/vehicles",
        headers=h,
        json={"registration_number": "KA01AB1234", "name": "Other", "max_load_kg": 10},
    )
    assert dup.status_code == 409


def test_vehicle_validation(client, auth):
    h = auth()
    res = client.post(
        "/api/vehicles", headers=h, json={"registration_number": "X", "name": "T", "max_load_kg": 0}
    )
    assert res.status_code == 422


def test_pagination_limits(client, auth):
    h = auth()
    assert client.get("/api/vehicles?limit=0", headers=h).status_code == 422
    assert client.get("/api/vehicles?limit=1000", headers=h).status_code == 422
    for i in range(3):
        _vehicle(client, h, reg=f"REG{i}")
    page = client.get("/api/vehicles?limit=2&offset=0", headers=h).json()
    assert page["total"] == 3 and len(page["items"]) == 2


def test_trip_lifecycle_updates_resources(client, auth):
    h = auth()
    v, d = _vehicle(client, h), _driver(client, h)
    trip = _trip(client, h, v, d).json()
    assert trip["status"] == "Draft"

    assert client.post(f"/api/trips/{trip['id']}/dispatch", headers=h).json()["status"] == "Dispatched"
    assert client.get(f"/api/vehicles/{v['id']}", headers=h).json()["status"] == "On Trip"
    assert client.get(f"/api/drivers/{d['id']}", headers=h).json()["status"] == "On Trip"

    done = client.post(
        f"/api/trips/{trip['id']}/complete",
        headers=h,
        json={"final_odometer": 150, "fuel_consumed": 12, "fuel_cost": 30},
    )
    assert done.status_code == 200 and done.json()["status"] == "Completed"
    vehicle = client.get(f"/api/vehicles/{v['id']}", headers=h).json()
    assert vehicle["status"] == "Available" and vehicle["odometer"] == 150

    again = client.post(f"/api/trips/{trip['id']}/cancel", headers=h)
    assert again.status_code == 400


def test_trip_rejects_overweight_cargo(client, auth):
    h = auth()
    res = _trip(client, h, _vehicle(client, h, max_load=100), _driver(client, h), cargo=101)
    assert res.status_code == 400
    assert "exceeds" in res.json()["detail"]


def test_trip_rejects_expired_license(client, auth):
    h = auth()
    expired = _driver(client, h, expiry=date.today() - timedelta(days=1))
    res = _trip(client, h, _vehicle(client, h), expired)
    assert res.status_code == 400
    assert "expired" in res.json()["detail"]


def test_vehicle_cannot_be_double_booked(client, auth):
    h = auth()
    v, d1, d2 = _vehicle(client, h), _driver(client, h, "DL-1"), _driver(client, h, "DL-2")
    t = _trip(client, h, v, d1).json()
    client.post(f"/api/trips/{t['id']}/dispatch", headers=h)
    assert _trip(client, h, v, d2).status_code == 400


def test_complete_rejects_lower_odometer(client, auth):
    h = auth()
    v = client.post(
        "/api/vehicles",
        headers=h,
        json={"registration_number": "ODO1", "name": "T", "max_load_kg": 100, "odometer": 500},
    ).json()
    t = _trip(client, h, v, _driver(client, h), cargo=10).json()
    client.post(f"/api/trips/{t['id']}/dispatch", headers=h)
    res = client.post(
        f"/api/trips/{t['id']}/complete", headers=h, json={"final_odometer": 100, "fuel_consumed": 0}
    )
    assert res.status_code == 400


def test_missing_trip_is_404(client, auth):
    assert client.get("/api/trips/999", headers=auth()).status_code == 404


def test_dispatch_is_manager_only(client, auth):
    mgr = auth("fleet_manager")
    v, d = _vehicle(client, mgr), _driver(client, mgr)
    t = _trip(client, mgr, v, d).json()
    drv = auth("driver")
    assert client.post(f"/api/trips/{t['id']}/dispatch", headers=drv).status_code == 403


def test_driver_cannot_complete_another_drivers_trip(client, auth):
    mgr = auth("fleet_manager")
    v, d = _vehicle(client, mgr), _driver(client, mgr)
    t = _trip(client, mgr, v, d).json()
    client.post(f"/api/trips/{t['id']}/dispatch", headers=mgr)
    drv = auth("driver")
    res = client.post(
        f"/api/trips/{t['id']}/complete", headers=drv, json={"final_odometer": 150, "fuel_consumed": 0}
    )
    assert res.status_code == 403
    assert client.get(f"/api/trips/{t['id']}", headers=mgr).json()["status"] == "Dispatched"


def test_vehicle_stays_in_shop_until_all_maintenance_closed(client, auth):
    h = auth()
    v = _vehicle(client, h)
    first = client.post("/api/maintenance", headers=h, json={"vehicle_id": v["id"], "title": "Brakes"}).json()
    second = client.post("/api/maintenance", headers=h, json={"vehicle_id": v["id"], "title": "Tyres"}).json()

    assert client.post(f"/api/maintenance/{first['id']}/close", headers=h).status_code == 200
    assert client.get(f"/api/vehicles/{v['id']}", headers=h).json()["status"] == "In Shop"

    assert client.post(f"/api/maintenance/{second['id']}/close", headers=h).status_code == 200
    assert client.get(f"/api/vehicles/{v['id']}", headers=h).json()["status"] == "Available"
