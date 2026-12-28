import { ApiError } from "../api/client";
import { loadStore, nextId, paginate, persistStore, publicUser } from "./store";
import type { DemoDriver, DemoStore, DemoUser, DemoVehicle } from "./types";

type Json = Record<string, unknown> | unknown[] | string | number | boolean | null;

const LICENSE_REMINDER_DAYS = 30;
const REVENUE_PER_KM = 40;

function fail(message: string, status = 400): never {
  throw new ApiError(message, status);
}

function parsePath(path: string): { pathname: string; query: URLSearchParams } {
  const url = new URL(path, "https://demo.transitops.local");
  return { pathname: url.pathname, query: url.searchParams };
}

function queryInt(query: URLSearchParams, key: string, fallback: number): number {
  const raw = query.get(key);
  if (raw === null || raw === "") return fallback;
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

function tokenUser(store: DemoStore, token: string | null): DemoUser {
  if (!token || !token.startsWith("demo-token-")) fail("Not authenticated", 401);
  const id = Number(token.replace("demo-token-", ""));
  const user = store.users.find((row) => row.id === id);
  if (!user) fail("Not authenticated", 401);
  return user;
}

function requireRoles(user: DemoUser, ...roles: string[]) {
  if (!roles.includes(user.role)) fail("You do not have permission for this action", 403);
}

function vehicleById(store: DemoStore, id: number): DemoVehicle {
  const vehicle = store.vehicles.find((row) => row.id === id);
  if (!vehicle) fail("Vehicle not found", 404);
  return vehicle;
}

function driverById(store: DemoStore, id: number): DemoDriver {
  const driver = store.drivers.find((row) => row.id === id);
  if (!driver) fail("Driver not found", 404);
  return driver;
}

function licenseExpired(expiry: string): boolean {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const date = new Date(expiry);
  date.setUTCHours(0, 0, 0, 0);
  return date < today;
}

function assertAssignable(driver: DemoDriver) {
  if (driver.status === "Suspended") {
    fail(`Driver '${driver.name}' is Suspended and cannot be assigned`);
  }
  if (licenseExpired(driver.license_expiry)) {
    fail(`Driver '${driver.name}' has an expired license`);
  }
  if (driver.status !== "Available") {
    fail(`Driver '${driver.name}' is not Available (status: ${driver.status})`);
  }
}

function operationalCost(store: DemoStore, vehicle: DemoVehicle) {
  const fuelLogs = store.fuelLogs.filter((row) => row.vehicle_id === vehicle.id);
  const fuel_cost = fuelLogs.reduce((sum, row) => sum + row.cost, 0);
  const fuel_liters = fuelLogs.reduce((sum, row) => sum + row.liters, 0);
  const maintenance_cost = store.maintenance
    .filter((row) => row.vehicle_id === vehicle.id && row.status === "Closed")
    .reduce((sum, row) => sum + row.estimated_cost, 0);
  const other_expenses = store.expenses
    .filter((row) => row.vehicle_id === vehicle.id)
    .reduce((sum, row) => sum + row.amount, 0);
  const distance_km = store.trips
    .filter((row) => row.vehicle_id === vehicle.id && row.status === "Completed")
    .reduce((sum, row) => sum + row.planned_distance, 0);
  const estimated_revenue = distance_km * REVENUE_PER_KM;
  const fuel_efficiency_km_per_l = fuel_liters > 0 ? Number((distance_km / fuel_liters).toFixed(2)) : null;
  const roi =
    vehicle.acquisition_cost > 0
      ? Number(((estimated_revenue - (maintenance_cost + fuel_cost)) / vehicle.acquisition_cost).toFixed(4))
      : null;
  return {
    vehicle_id: vehicle.id,
    registration_number: vehicle.registration_number,
    name: vehicle.name,
    status: vehicle.status,
    vehicle_type: vehicle.vehicle_type,
    fuel_cost,
    fuel_liters,
    distance_km,
    fuel_efficiency_km_per_l,
    maintenance_cost,
    other_expenses,
    estimated_revenue,
    total_operational_cost: fuel_cost + maintenance_cost + other_expenses,
    acquisition_cost: vehicle.acquisition_cost,
    roi,
  };
}

function reminderRows(store: DemoStore) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return store.drivers
    .map((driver) => {
      const expiry = new Date(driver.license_expiry);
      expiry.setUTCHours(0, 0, 0, 0);
      const days_remaining = Math.round((expiry.getTime() - today.getTime()) / 86400000);
      const user = driver.user_id ? store.users.find((row) => row.id === driver.user_id) : null;
      return {
        driver_id: driver.id,
        driver_name: driver.name,
        license_number: driver.license_number,
        license_expiry: driver.license_expiry,
        days_remaining,
        email: user?.email ?? null,
      };
    })
    .filter((row) => row.days_remaining <= LICENSE_REMINDER_DAYS)
    .sort((a, b) => a.days_remaining - b.days_remaining);
}

function csvEscape(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function buildCsv(store: DemoStore): string {
  const header = [
    "vehicle_id",
    "registration_number",
    "status",
    "distance_km",
    "fuel_liters",
    "fuel_efficiency_km_per_l",
    "fuel_cost",
    "maintenance_cost",
    "other_expenses",
    "estimated_revenue",
    "acquisition_cost",
    "roi",
    "total",
  ];
  const lines = [header.join(",")];
  for (const vehicle of store.vehicles) {
    const costs = operationalCost(store, vehicle);
    lines.push(
      [
        costs.vehicle_id,
        costs.registration_number,
        costs.status,
        costs.distance_km,
        costs.fuel_liters,
        costs.fuel_efficiency_km_per_l ?? "",
        costs.fuel_cost,
        costs.maintenance_cost,
        costs.other_expenses,
        costs.estimated_revenue,
        costs.acquisition_cost,
        costs.roi ?? "",
        costs.total_operational_cost,
      ]
        .map(csvEscape)
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

function buildPdf(store: DemoStore): Blob {
  const rows = store.vehicles.map((vehicle) => operationalCost(store, vehicle));
  const lines = [
    "TransitOps operational report (demo workspace)",
    `Generated ${new Date().toISOString().slice(0, 10)}`,
    "",
    ...rows.map(
      (row) =>
        `${row.registration_number}  ${row.status}  cost ${row.total_operational_cost.toFixed(0)}  ROI ${row.roi ?? "n/a"}`,
    ),
  ];
  const text = lines.join("\\n").replace(/[()]/g, "");
  const stream = `BT /F1 11 Tf 48 740 Td (${text.slice(0, 1800)}) Tj ET`;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];
  let offset = 9;
  const offsets = [0];
  let body = "%PDF-1.4\n";
  for (const obj of objects) {
    offsets.push(offset);
    body += obj;
    offset += obj.length;
  }
  const xrefStart = body.length;
  let xref = `xref\n0 6\n0000000000 65535 f \n`;
  for (let i = 1; i <= 5; i += 1) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  body += `${xref}trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return new Blob([body], { type: "application/pdf" });
}

async function readJson(body: BodyInit | null | undefined): Promise<Record<string, unknown>> {
  if (!body) return {};
  if (typeof body === "string") {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return {};
}

export async function demoRequest(
  method: string,
  path: string,
  options: { token?: string | null; body?: BodyInit | null; formData?: FormData | null } = {},
): Promise<Response> {
  const store = loadStore();
  const { pathname, query } = parsePath(path);
  const verb = method.toUpperCase();
  const payload = options.formData ? {} : await readJson(options.body ?? null);
  const token = options.token ?? null;

  const json = (data: Json, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    });

  try {
    if (pathname === "/api/health" && verb === "GET") {
      return json({ status: "ok", service: "transitops-demo" });
    }

    if (pathname === "/api/auth/login" && verb === "POST") {
      const email = String(payload.email ?? "").trim().toLowerCase();
      const password = String(payload.password ?? "");
      const user = store.users.find((row) => row.email === email && row.password === password);
      if (!user) fail("Invalid email or password", 401);
      return json({
        access_token: `demo-token-${user.id}`,
        token_type: "bearer",
        user: publicUser(user),
      });
    }

    if (pathname === "/api/auth/logout" && verb === "POST") {
      return json({ ok: true });
    }

    if (pathname === "/api/auth/register" && verb === "POST") {
      fail("Public registration is disabled in the demo workspace. Sign in with a listed account.", 403);
    }

    const user = tokenUser(store, token);

    if (pathname === "/api/auth/me" && verb === "GET") {
      return json(publicUser(user));
    }

    const limit = queryInt(query, "limit", 25);
    const offset = queryInt(query, "offset", 0);
    const statusFilter = query.get("status");

    if (pathname === "/api/vehicles" && verb === "GET") {
      let rows = [...store.vehicles].sort((a, b) => b.id - a.id);
      if (statusFilter) rows = rows.filter((row) => row.status === statusFilter);
      return json(paginate(rows, limit, offset));
    }

    if (pathname === "/api/vehicles/dispatch-pool" && verb === "GET") {
      return json(store.vehicles.filter((row) => row.status === "Available"));
    }

    if (pathname === "/api/vehicles" && verb === "POST") {
      requireRoles(user, "fleet_manager");
      const registration = String(payload.registration_number ?? "").trim().toUpperCase();
      if (!registration) fail("Registration number is required");
      if (store.vehicles.some((row) => row.registration_number === registration)) {
        fail(`Registration number '${registration}' already exists`, 409);
      }
      const vehicle: DemoVehicle = {
        id: nextId(store, "vehicles"),
        registration_number: registration,
        name: String(payload.name ?? "").trim() || registration,
        vehicle_type: String(payload.vehicle_type ?? "Van"),
        max_load_kg: Number(payload.max_load_kg ?? 0),
        odometer: Number(payload.odometer ?? 0),
        acquisition_cost: Number(payload.acquisition_cost ?? 0),
        status: "Available",
        region: payload.region ? String(payload.region) : null,
      };
      store.vehicles.push(vehicle);
      persistStore();
      return json(vehicle, 201);
    }

    const vehicleMatch = pathname.match(/^\/api\/vehicles\/(\d+)$/);
    if (vehicleMatch && verb === "GET") {
      return json(vehicleById(store, Number(vehicleMatch[1])));
    }

    const docsMatch = pathname.match(/^\/api\/vehicles\/(\d+)\/documents$/);
    if (docsMatch && verb === "GET") {
      const vehicleId = Number(docsMatch[1]);
      vehicleById(store, vehicleId);
      return json(store.documents.filter((row) => row.vehicle_id === vehicleId));
    }
    if (docsMatch && verb === "POST") {
      requireRoles(user, "fleet_manager");
      const vehicleId = Number(docsMatch[1]);
      vehicleById(store, vehicleId);
      const form = options.formData;
      const file = form?.get("file");
      const docType = String(form?.get("doc_type") ?? "Other");
      const fileName = file instanceof File ? file.name : "document.bin";
      const doc = {
        id: nextId(store, "documents"),
        vehicle_id: vehicleId,
        doc_type: docType,
        file_name: fileName,
        file_path: `demo/${fileName}`,
        uploaded_at: new Date().toISOString(),
      };
      store.documents.push(doc);
      persistStore();
      return json(doc, 201);
    }

    if (pathname === "/api/drivers" && verb === "GET") {
      let rows = [...store.drivers].sort((a, b) => b.id - a.id);
      if (statusFilter) rows = rows.filter((row) => row.status === statusFilter);
      return json(paginate(rows, limit, offset));
    }

    if (pathname === "/api/drivers" && verb === "POST") {
      requireRoles(user, "fleet_manager", "safety_officer");
      const license = String(payload.license_number ?? "").trim().toUpperCase();
      if (store.drivers.some((row) => row.license_number === license)) {
        fail(`License number '${license}' already exists`, 409);
      }
      const driver: DemoDriver = {
        id: nextId(store, "drivers"),
        name: String(payload.name ?? "").trim(),
        license_number: license,
        license_category: String(payload.license_category ?? "LMV"),
        license_expiry: String(payload.license_expiry ?? ""),
        contact_number: payload.contact_number ? String(payload.contact_number) : null,
        safety_score: Number(payload.safety_score ?? 100),
        status: "Available",
        user_id: null,
      };
      store.drivers.push(driver);
      persistStore();
      return json(driver, 201);
    }

    const driverMatch = pathname.match(/^\/api\/drivers\/(\d+)$/);
    if (driverMatch && verb === "PATCH") {
      requireRoles(user, "fleet_manager", "safety_officer");
      const driver = driverById(store, Number(driverMatch[1]));
      if (typeof payload.status === "string") driver.status = payload.status;
      persistStore();
      return json(driver);
    }

    if (pathname === "/api/drivers/license-reminders" && verb === "GET") {
      requireRoles(user, "fleet_manager", "safety_officer");
      return json(reminderRows(store));
    }

    if (pathname === "/api/drivers/license-reminders/send" && verb === "POST") {
      requireRoles(user, "fleet_manager", "safety_officer");
      fail("Email delivery is not configured in the demo workspace. Reminder dates remain visible on this page.");
    }

    if (pathname === "/api/trips" && verb === "GET") {
      let rows = [...store.trips].sort((a, b) => b.id - a.id);
      if (user.role === "driver" && user.driver_id) {
        rows = rows.filter((row) => row.driver_id === user.driver_id);
      }
      if (statusFilter) rows = rows.filter((row) => row.status === statusFilter);
      return json(paginate(rows, limit, offset));
    }

    if (pathname === "/api/trips" && verb === "POST") {
      requireRoles(user, "fleet_manager", "driver");
      const vehicle = vehicleById(store, Number(payload.vehicle_id));
      const driver = driverById(store, Number(payload.driver_id));
      if (vehicle.status === "Retired" || vehicle.status === "In Shop") {
        fail(`Vehicle '${vehicle.registration_number}' is ${vehicle.status} and cannot be dispatched`);
      }
      if (vehicle.status === "On Trip") {
        fail(`Vehicle '${vehicle.registration_number}' is already On Trip`);
      }
      if (vehicle.status !== "Available") {
        fail(`Vehicle must be Available (current: ${vehicle.status})`);
      }
      assertAssignable(driver);
      const cargo = Number(payload.cargo_weight ?? 0);
      if (cargo > vehicle.max_load_kg) {
        fail(`Cargo weight ${cargo} kg exceeds vehicle capacity ${vehicle.max_load_kg} kg`);
      }
      const trip = {
        id: nextId(store, "trips"),
        source: String(payload.source ?? "").trim(),
        destination: String(payload.destination ?? "").trim(),
        vehicle_id: vehicle.id,
        driver_id: driver.id,
        cargo_weight: cargo,
        planned_distance: Number(payload.planned_distance ?? 0),
        status: "Draft",
        final_odometer: null,
        fuel_consumed: null,
        created_at: new Date().toISOString(),
        created_by: user.id,
      };
      store.trips.push(trip);
      persistStore();
      return json(trip, 201);
    }

    const tripAction = pathname.match(/^\/api\/trips\/(\d+)\/(dispatch|complete|cancel)$/);
    if (tripAction && verb === "POST") {
      const trip = store.trips.find((row) => row.id === Number(tripAction[1]));
      if (!trip) fail("Trip not found", 404);
      const action = tripAction[2];
      const vehicle = vehicleById(store, trip.vehicle_id);
      const driver = driverById(store, trip.driver_id);

      if (action === "dispatch") {
        requireRoles(user, "fleet_manager");
        if (trip.status !== "Draft") fail(`Only Draft trips can be dispatched (current: ${trip.status})`);
        if (vehicle.status !== "Available") {
          fail(`Vehicle '${vehicle.registration_number}' is not Available (status: ${vehicle.status})`);
        }
        assertAssignable(driver);
        if (trip.cargo_weight > vehicle.max_load_kg) {
          fail(`Cargo weight ${trip.cargo_weight} kg exceeds capacity ${vehicle.max_load_kg} kg`);
        }
        trip.status = "Dispatched";
        vehicle.status = "On Trip";
        driver.status = "On Trip";
      }

      if (action === "complete") {
        requireRoles(user, "fleet_manager", "driver");
        if (user.role === "driver" && user.driver_id !== trip.driver_id) {
          fail("Drivers can only complete their own trips", 403);
        }
        if (trip.status !== "Dispatched") fail(`Only Dispatched trips can be completed (current: ${trip.status})`);
        const finalOdo = Number(payload.final_odometer ?? 0);
        if (finalOdo < vehicle.odometer) fail("Final odometer cannot be less than current vehicle odometer");
        const fuel = Number(payload.fuel_consumed ?? 0);
        trip.status = "Completed";
        trip.final_odometer = finalOdo;
        trip.fuel_consumed = fuel;
        vehicle.odometer = finalOdo;
        vehicle.status = "Available";
        driver.status = "Available";
        if (fuel > 0) {
          store.fuelLogs.push({
            id: nextId(store, "fuelLogs"),
            vehicle_id: vehicle.id,
            liters: fuel,
            cost: Number(payload.fuel_cost ?? 0),
            trip_id: trip.id,
            logged_at: new Date().toISOString(),
          });
        }
      }

      if (action === "cancel") {
        requireRoles(user, "fleet_manager");
        if (trip.status === "Completed") fail("Completed trips cannot be cancelled");
        if (trip.status === "Cancelled") fail("Trip is already Cancelled");
        if (trip.status === "Dispatched") {
          vehicle.status = "Available";
          driver.status = "Available";
        }
        trip.status = "Cancelled";
      }

      persistStore();
      return json(trip);
    }

    if (pathname === "/api/maintenance" && verb === "GET") {
      let rows = [...store.maintenance].sort((a, b) => b.id - a.id);
      if (statusFilter) rows = rows.filter((row) => row.status === statusFilter);
      return json(paginate(rows, limit, offset));
    }

    if (pathname === "/api/maintenance" && verb === "POST") {
      requireRoles(user, "fleet_manager");
      const vehicle = vehicleById(store, Number(payload.vehicle_id));
      if (vehicle.status === "Retired") fail("Cannot open maintenance on a Retired vehicle");
      if (vehicle.status === "On Trip") {
        fail("Cannot open maintenance while vehicle is On Trip — complete or cancel the trip first");
      }
      const log = {
        id: nextId(store, "maintenance"),
        vehicle_id: vehicle.id,
        title: String(payload.title ?? "").trim(),
        description: payload.description ? String(payload.description) : null,
        estimated_cost: Number(payload.estimated_cost ?? 0),
        status: "Open",
        opened_at: new Date().toISOString(),
        closed_at: null,
      };
      vehicle.status = "In Shop";
      store.maintenance.push(log);
      persistStore();
      return json(log, 201);
    }

    const maintClose = pathname.match(/^\/api\/maintenance\/(\d+)\/close$/);
    if (maintClose && verb === "POST") {
      requireRoles(user, "fleet_manager");
      const log = store.maintenance.find((row) => row.id === Number(maintClose[1]));
      if (!log) fail("Maintenance log not found", 404);
      if (log.status !== "Open") fail("Maintenance log is already closed");
      log.status = "Closed";
      log.closed_at = new Date().toISOString();
      const vehicle = vehicleById(store, log.vehicle_id);
      if (vehicle.status === "In Shop") vehicle.status = "Available";
      persistStore();
      return json(log);
    }

    if (pathname === "/api/fuel-logs" && verb === "GET") {
      let rows = [...store.fuelLogs].sort((a, b) => b.id - a.id);
      const vehicleId = query.get("vehicle_id");
      if (vehicleId) rows = rows.filter((row) => row.vehicle_id === Number(vehicleId));
      return json(paginate(rows, limit, offset));
    }

    if (pathname === "/api/fuel-logs" && verb === "POST") {
      requireRoles(user, "fleet_manager", "financial_analyst", "driver");
      const vehicle = vehicleById(store, Number(payload.vehicle_id));
      const row = {
        id: nextId(store, "fuelLogs"),
        vehicle_id: vehicle.id,
        liters: Number(payload.liters ?? 0),
        cost: Number(payload.cost ?? 0),
        trip_id: payload.trip_id ? Number(payload.trip_id) : null,
        logged_at: new Date().toISOString(),
      };
      store.fuelLogs.push(row);
      persistStore();
      return json(row, 201);
    }

    if (pathname === "/api/expenses" && verb === "GET") {
      return json(paginate([...store.expenses].sort((a, b) => b.id - a.id), limit, offset));
    }

    if (pathname === "/api/expenses" && verb === "POST") {
      requireRoles(user, "fleet_manager", "financial_analyst");
      const vehicle = vehicleById(store, Number(payload.vehicle_id));
      const row = {
        id: nextId(store, "expenses"),
        vehicle_id: vehicle.id,
        category: String(payload.category ?? "Other"),
        amount: Number(payload.amount ?? 0),
        note: payload.note ? String(payload.note) : null,
        logged_at: new Date().toISOString(),
      };
      store.expenses.push(row);
      persistStore();
      return json(row, 201);
    }

    if (pathname === "/api/dashboard/kpis" && verb === "GET") {
      const total = store.vehicles.length;
      const retired = store.vehicles.filter((row) => row.status === "Retired").length;
      const onTrip = store.vehicles.filter((row) => row.status === "On Trip").length;
      const active = total - retired;
      return json({
        active_vehicles: active,
        available_vehicles: store.vehicles.filter((row) => row.status === "Available").length,
        vehicles_on_trip: onTrip,
        vehicles_in_shop: store.vehicles.filter((row) => row.status === "In Shop").length,
        active_trips: store.trips.filter((row) => row.status === "Dispatched").length,
        pending_trips: store.trips.filter((row) => row.status === "Draft").length,
        drivers_on_duty: store.drivers.filter((row) => row.status === "Available" || row.status === "On Trip").length,
        fleet_utilization_pct: active ? Number(((onTrip / active) * 100).toFixed(1)) : 0,
        safety_alerts: store.drivers.filter((row) => row.status === "Suspended" || row.safety_score < 70).length,
      });
    }

    if (pathname === "/api/reports/operational-costs" && verb === "GET") {
      requireRoles(user, "fleet_manager", "financial_analyst");
      return json({ items: store.vehicles.map((vehicle) => operationalCost(store, vehicle)) });
    }

    if (pathname === "/api/reports/operational.csv" && verb === "GET") {
      requireRoles(user, "fleet_manager", "financial_analyst");
      return new Response(buildCsv(store), {
        status: 200,
        headers: { "Content-Type": "text/csv" },
      });
    }

    if (pathname === "/api/reports/operational.pdf" && verb === "GET") {
      requireRoles(user, "fleet_manager", "financial_analyst");
      return new Response(buildPdf(store), {
        status: 200,
        headers: { "Content-Type": "application/pdf" },
      });
    }

    fail("Not found", 404);
  } catch (err) {
    if (err instanceof ApiError) {
      return json({ detail: err.message, error: err.message, code: err.status }, err.status);
    }
    const message = err instanceof Error ? err.message : "Demo request failed";
    return json({ detail: message, error: message, code: 500 }, 500);
  }
}
