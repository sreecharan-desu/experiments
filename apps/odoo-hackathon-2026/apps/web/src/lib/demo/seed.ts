import { DEMO_PASSWORD } from "../../constants";
import type { DemoStore } from "./types";

function daysFromToday(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function daysAgoIso(days: number, hour = 10): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  date.setUTCHours(hour, 15, 0, 0);
  return date.toISOString();
}

export function createSeedStore(): DemoStore {
  return {
    nextId: {
      users: 5,
      vehicles: 9,
      drivers: 9,
      trips: 13,
      maintenance: 4,
      fuelLogs: 7,
      expenses: 6,
      documents: 2,
    },
    users: [
      { id: 1, email: "fleet@example.com", name: "Fleet Manager", role: "fleet_manager", password: DEMO_PASSWORD, driver_id: null },
      { id: 2, email: "driver@example.com", name: "Alex", role: "driver", password: DEMO_PASSWORD, driver_id: 1 },
      { id: 3, email: "safety@example.com", name: "Safety Officer", role: "safety_officer", password: DEMO_PASSWORD, driver_id: null },
      { id: 4, email: "finance@example.com", name: "Finance Analyst", role: "financial_analyst", password: DEMO_PASSWORD, driver_id: null },
    ],
    vehicles: [
      { id: 1, registration_number: "MH04AB1234", name: "Van 05", vehicle_type: "Van", max_load_kg: 500, odometer: 12000, acquisition_cost: 850000, status: "Available", region: "West" },
      { id: 2, registration_number: "DL01XY9876", name: "Truck 12", vehicle_type: "Truck", max_load_kg: 2000, odometer: 45000, acquisition_cost: 1500000, status: "In Shop", region: "North" },
      { id: 3, registration_number: "GJ05ZZ5555", name: "Van 99", vehicle_type: "Van", max_load_kg: 300, odometer: 80000, acquisition_cost: 400000, status: "Retired", region: "East" },
      { id: 4, registration_number: "KA50IY5341", name: "Truck 08", vehicle_type: "Truck", max_load_kg: 1800, odometer: 33210, acquisition_cost: 1720000, status: "On Trip", region: "South" },
      { id: 5, registration_number: "UP32ZG1102", name: "Van 14", vehicle_type: "Van", max_load_kg: 650, odometer: 18440, acquisition_cost: 910000, status: "On Trip", region: "North" },
      { id: 6, registration_number: "TS09PQ4410", name: "SUV 03", vehicle_type: "SUV", max_load_kg: 420, odometer: 22100, acquisition_cost: 1280000, status: "Available", region: "South" },
      { id: 7, registration_number: "MH12KT7788", name: "Pickup 02", vehicle_type: "Pickup", max_load_kg: 900, odometer: 27650, acquisition_cost: 740000, status: "Available", region: "West" },
      { id: 8, registration_number: "TN07BC2201", name: "Van 21", vehicle_type: "Van", max_load_kg: 480, odometer: 9800, acquisition_cost: 820000, status: "Available", region: "South" },
    ],
    drivers: [
      { id: 1, name: "Alex", license_number: "DL-ALEX-001", license_category: "LMV", license_expiry: daysFromToday(365), contact_number: "+91-9000000001", safety_score: 92, status: "Available", user_id: 2 },
      { id: 2, name: "Expired Sam", license_number: "DL-SAM-EXP", license_category: "LMV", license_expiry: daysFromToday(-10), contact_number: "+91-9000000002", safety_score: 60, status: "Available", user_id: null },
      { id: 3, name: "Priya Reddy", license_number: "DL-1003-21", license_category: "HMV", license_expiry: daysFromToday(18), contact_number: "+91-9000000003", safety_score: 88, status: "On Trip", user_id: null },
      { id: 4, name: "Vikram Khan", license_number: "DL-1004-44", license_category: "HMV", license_expiry: daysFromToday(240), contact_number: "+91-9000000004", safety_score: 81, status: "On Trip", user_id: null },
      { id: 5, name: "Riya Singh", license_number: "DL-1005-09", license_category: "LMV", license_expiry: daysFromToday(410), contact_number: "+91-9000000005", safety_score: 95, status: "Available", user_id: null },
      { id: 6, name: "Neha Sharma", license_number: "DL-1006-17", license_category: "MGV", license_expiry: daysFromToday(120), contact_number: "+91-9000000006", safety_score: 74, status: "Off Duty", user_id: null },
      { id: 7, name: "Arjun Patel", license_number: "DL-1007-33", license_category: "LMV", license_expiry: daysFromToday(300), contact_number: "+91-9000000007", safety_score: 67, status: "Suspended", user_id: null },
      { id: 8, name: "Meera Nair", license_number: "DL-1008-52", license_category: "LMV", license_expiry: daysFromToday(90), contact_number: "+91-9000000008", safety_score: 90, status: "Available", user_id: null },
    ],
    trips: [
      { id: 1, source: "Gandhinagar Depot", destination: "Ahmedabad Hub", vehicle_id: 5, driver_id: 3, cargo_weight: 420, planned_distance: 86, status: "Dispatched", final_odometer: null, fuel_consumed: null, created_at: daysAgoIso(0, 8), created_by: 1 },
      { id: 2, source: "Bengaluru Yard", destination: "Kochi Terminal", vehicle_id: 4, driver_id: 4, cargo_weight: 1100, planned_distance: 540, status: "Dispatched", final_odometer: null, fuel_consumed: null, created_at: daysAgoIso(1, 7), created_by: 1 },
      { id: 3, source: "Pune Depot", destination: "Mumbai Hub", vehicle_id: 1, driver_id: 1, cargo_weight: 180, planned_distance: 148, status: "Draft", final_odometer: null, fuel_consumed: null, created_at: daysAgoIso(0, 11), created_by: 1 },
      { id: 4, source: "Hyderabad Yard", destination: "Nagpur Hub", vehicle_id: 6, driver_id: 5, cargo_weight: 210, planned_distance: 502, status: "Completed", final_odometer: 22602, fuel_consumed: 46.2, created_at: daysAgoIso(6, 9), created_by: 1 },
      { id: 5, source: "Surat Depot", destination: "Vadodara Hub", vehicle_id: 7, driver_id: 8, cargo_weight: 340, planned_distance: 156, status: "Completed", final_odometer: 27806, fuel_consumed: 18.4, created_at: daysAgoIso(9, 10), created_by: 1 },
      { id: 6, source: "Chennai Yard", destination: "Bengaluru Hub", vehicle_id: 8, driver_id: 1, cargo_weight: 260, planned_distance: 346, status: "Completed", final_odometer: 10146, fuel_consumed: 31.5, created_at: daysAgoIso(12, 8), created_by: 1 },
      { id: 7, source: "Jaipur Depot", destination: "Delhi Hub", vehicle_id: 2, driver_id: 3, cargo_weight: 900, planned_distance: 280, status: "Cancelled", final_odometer: null, fuel_consumed: null, created_at: daysAgoIso(4, 13), created_by: 1 },
      { id: 8, source: "Noida Yard", destination: "Gurugram Hub", vehicle_id: 1, driver_id: 5, cargo_weight: 150, planned_distance: 42, status: "Completed", final_odometer: 11840, fuel_consumed: 5.1, created_at: daysAgoIso(18, 9), created_by: 1 },
      { id: 9, source: "Indore Depot", destination: "Bhopal Hub", vehicle_id: 7, driver_id: 8, cargo_weight: 410, planned_distance: 196, status: "Completed", final_odometer: 27460, fuel_consumed: 21.8, created_at: daysAgoIso(21, 10), created_by: 1 },
      { id: 10, source: "Kolkata Yard", destination: "Bhubaneswar Hub", vehicle_id: 4, driver_id: 4, cargo_weight: 980, planned_distance: 440, status: "Completed", final_odometer: 32880, fuel_consumed: 52.0, created_at: daysAgoIso(27, 7), created_by: 1 },
      { id: 11, source: "Ahmedabad Depot", destination: "Rajkot Hub", vehicle_id: 8, driver_id: 1, cargo_weight: 190, planned_distance: 216, status: "Draft", final_odometer: null, fuel_consumed: null, created_at: daysAgoIso(1, 16), created_by: 2 },
      { id: 12, source: "Pune Depot", destination: "Nashik Hub", vehicle_id: 6, driver_id: 5, cargo_weight: 175, planned_distance: 210, status: "Completed", final_odometer: 22310, fuel_consumed: 19.6, created_at: daysAgoIso(33, 8), created_by: 1 },
    ],
    maintenance: [
      { id: 1, vehicle_id: 2, title: "Brake pad replacement", description: "Front axle pads worn below service limit.", estimated_cost: 18500, status: "Open", opened_at: daysAgoIso(2, 9), closed_at: null },
      { id: 2, vehicle_id: 1, title: "Scheduled 12,000 km service", description: "Oil, filters, and inspection completed.", estimated_cost: 9200, status: "Closed", opened_at: daysAgoIso(40, 10), closed_at: daysAgoIso(38, 16) },
      { id: 3, vehicle_id: 4, title: "Clutch inspection", description: "Pedal travel outside specification.", estimated_cost: 24000, status: "Closed", opened_at: daysAgoIso(55, 11), closed_at: daysAgoIso(53, 15) },
    ],
    fuelLogs: [
      { id: 1, vehicle_id: 6, liters: 46.2, cost: 4389, trip_id: 4, logged_at: daysAgoIso(6, 18) },
      { id: 2, vehicle_id: 7, liters: 18.4, cost: 1766, trip_id: 5, logged_at: daysAgoIso(9, 17) },
      { id: 3, vehicle_id: 8, liters: 31.5, cost: 3024, trip_id: 6, logged_at: daysAgoIso(12, 19) },
      { id: 4, vehicle_id: 1, liters: 22.0, cost: 2112, trip_id: null, logged_at: daysAgoIso(3, 8) },
      { id: 5, vehicle_id: 4, liters: 52.0, cost: 5096, trip_id: 10, logged_at: daysAgoIso(27, 20) },
      { id: 6, vehicle_id: 7, liters: 21.8, cost: 2093, trip_id: 9, logged_at: daysAgoIso(21, 18) },
    ],
    expenses: [
      { id: 1, vehicle_id: 4, category: "Toll", amount: 1860, note: "Bengaluru–Kochi corridor", logged_at: daysAgoIso(1, 14) },
      { id: 2, vehicle_id: 5, category: "Toll", amount: 420, note: "Gandhinagar–Ahmedabad", logged_at: daysAgoIso(0, 12) },
      { id: 3, vehicle_id: 1, category: "Cleaning", amount: 650, note: "Depot wash", logged_at: daysAgoIso(5, 9) },
      { id: 4, vehicle_id: 7, category: "Permit", amount: 2400, note: "Interstate permit renewal", logged_at: daysAgoIso(14, 11) },
      { id: 5, vehicle_id: 8, category: "Other", amount: 380, note: "Parking at Chennai yard", logged_at: daysAgoIso(12, 21) },
    ],
    documents: [
      { id: 1, vehicle_id: 1, doc_type: "Registration", file_name: "MH04AB1234-rc.pdf", file_path: "demo/MH04AB1234-rc.pdf", uploaded_at: daysAgoIso(80, 10) },
    ],
  };
}
