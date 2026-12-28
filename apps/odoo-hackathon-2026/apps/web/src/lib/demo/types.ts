export type DemoUser = {
  id: number;
  email: string;
  name: string;
  role: string;
  password: string;
  driver_id: number | null;
};

export type DemoVehicle = {
  id: number;
  registration_number: string;
  name: string;
  vehicle_type: string;
  max_load_kg: number;
  odometer: number;
  acquisition_cost: number;
  status: string;
  region: string | null;
};

export type DemoDriver = {
  id: number;
  name: string;
  license_number: string;
  license_category: string;
  license_expiry: string;
  contact_number: string | null;
  safety_score: number;
  status: string;
  user_id: number | null;
};

export type DemoTrip = {
  id: number;
  source: string;
  destination: string;
  vehicle_id: number;
  driver_id: number;
  cargo_weight: number;
  planned_distance: number;
  status: string;
  final_odometer: number | null;
  fuel_consumed: number | null;
  created_at: string | null;
  created_by: number | null;
};

export type DemoMaintenance = {
  id: number;
  vehicle_id: number;
  title: string;
  description: string | null;
  estimated_cost: number;
  status: string;
  opened_at: string | null;
  closed_at: string | null;
};

export type DemoFuelLog = {
  id: number;
  vehicle_id: number;
  liters: number;
  cost: number;
  trip_id: number | null;
  logged_at: string | null;
};

export type DemoExpense = {
  id: number;
  vehicle_id: number;
  category: string;
  amount: number;
  note: string | null;
  logged_at: string | null;
};

export type DemoDocument = {
  id: number;
  vehicle_id: number;
  doc_type: string;
  file_name: string;
  file_path: string;
  uploaded_at: string | null;
};

export type DemoStore = {
  nextId: Record<string, number>;
  users: DemoUser[];
  vehicles: DemoVehicle[];
  drivers: DemoDriver[];
  trips: DemoTrip[];
  maintenance: DemoMaintenance[];
  fuelLogs: DemoFuelLog[];
  expenses: DemoExpense[];
  documents: DemoDocument[];
};
