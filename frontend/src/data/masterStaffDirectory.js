// frontend/src/data/masterStaffDirectory.js
// ─────────────────────────────────────────────────────────────────────────────
// SINGLE SOURCE OF TRUTH — Master Staff / Vehicle Directory
//
// All modules (Fleet, Workforce, Attendance, Executive Overview, CityOpsMap)
// must reference this file for driver headcount, vehicle assignments, and
// contact details. Any update here propagates automatically to all views.
//
// Total registered drivers: 22 (matches DPR field staff deployment plan)
// ─────────────────────────────────────────────────────────────────────────────

export const MASTER_DRIVERS = [
  // id           Unique driver ID (DRV-NNN)
  // name         Full name
  // ward         Primary ward assignment
  // role         Job role title
  // status       Today's status: 'on_duty' | 'checked_in' | 'absent'
  // checkIn      Clock-in time, or '—' if absent
  // trips        Trips completed today
  // completion   Route completion %
  // phone        Contact number
  // truckNo      Vehicle registration plate
  // truckType    Vehicle type
  // capacity     Load capacity
  // route        Assigned route description
  // lat / lng    Current GPS position (simulated when offline)
  { id: 'DRV-001', name: 'Ravi Kumar',       ward: 'Ward 1',  role: 'Compactor Driver',  status: 'on_duty',    checkIn: '06:12', trips: 4, completion: 92, phone: '+91 94400 11201', truckNo: 'AP 39 AB 0101', truckType: 'Compactor Truck',  capacity: '8 T',  route: 'Ward 1–3, 12 stops',          lat: 16.5120, lng: 80.5010 },
  { id: 'DRV-002', name: 'Suresh Babu',      ward: 'Ward 2',  role: 'Tipper Driver',     status: 'on_duty',    checkIn: '06:08', trips: 5, completion: 88, phone: '+91 94400 11202', truckNo: 'AP 39 AB 0202', truckType: 'Tipper Truck',     capacity: '6 T',  route: 'Ward 2–4, 10 stops',          lat: 16.5180, lng: 80.5060 },
  { id: 'DRV-003', name: 'Naresh Reddy',     ward: 'Ward 3',  role: 'Compactor Driver',  status: 'on_duty',    checkIn: '06:20', trips: 3, completion: 76, phone: '+91 94400 11203', truckNo: 'AP 39 AB 0303', truckType: 'Compactor Truck',  capacity: '8 T',  route: 'Ward 3, 8 stops',             lat: 16.5240, lng: 80.5110 },
  { id: 'DRV-004', name: 'Prasad Rao',       ward: 'Ward 4',  role: 'Dumper Driver',     status: 'on_duty',    checkIn: '06:05', trips: 3, completion: 95, phone: '+91 94400 11204', truckNo: 'AP 39 AB 0404', truckType: 'Dumper Truck',     capacity: '10 T', route: 'Ward 4–5, 9 stops',           lat: 16.5300, lng: 80.5070 },
  { id: 'DRV-005', name: 'Kishore Varma',    ward: 'Ward 5',  role: 'Mini-Truck Driver', status: 'checked_in', checkIn: '07:15', trips: 6, completion: 80, phone: '+91 94400 11205', truckNo: 'AP 39 AB 0505', truckType: 'Mini Truck',       capacity: '3 T',  route: 'Ward 5, 7 stops',             lat: 16.5160, lng: 80.4970 },
  { id: 'DRV-006', name: 'Srinivas Murthy',  ward: 'Ward 6',  role: 'Compactor Driver',  status: 'on_duty',    checkIn: '06:30', trips: 4, completion: 91, phone: '+91 94400 11206', truckNo: 'AP 39 AB 0606', truckType: 'Compactor Truck',  capacity: '8 T',  route: 'Ward 6, 11 stops',            lat: 16.5090, lng: 80.5090 },
  { id: 'DRV-007', name: 'Venkat Raju',      ward: 'Ward 7',  role: 'Tipper Driver',     status: 'on_duty',    checkIn: '06:18', trips: 5, completion: 84, phone: '+91 94400 11207', truckNo: 'AP 39 AB 0707', truckType: 'Tipper Truck',     capacity: '6 T',  route: 'Ward 7–8, 10 stops',          lat: 16.5260, lng: 80.4980 },
  { id: 'DRV-008', name: 'Mohan Das',        ward: 'Ward 8',  role: 'Compactor Driver',  status: 'absent',     checkIn: '—',     trips: 0, completion: 0,  phone: '+91 94400 11208', truckNo: 'AP 39 AB 0808', truckType: 'Compactor Truck',  capacity: '8 T',  route: 'Ward 8 (reassigned)',          lat: 16.5350, lng: 80.5050 },
  { id: 'DRV-009', name: 'Rajesh Patil',     ward: 'Ward 9',  role: 'Dumper Driver',     status: 'on_duty',    checkIn: '06:10', trips: 3, completion: 89, phone: '+91 94400 11209', truckNo: 'AP 39 AB 0909', truckType: 'Dumper Truck',     capacity: '10 T', route: 'Ward 9–10, 8 stops',          lat: 16.5140, lng: 80.5150 },
  { id: 'DRV-010', name: 'Anil Sharma',      ward: 'Ward 10', role: 'Mini-Truck Driver', status: 'on_duty',    checkIn: '06:25', trips: 7, completion: 96, phone: '+91 94400 11210', truckNo: 'AP 39 AB 1010', truckType: 'Mini Truck',       capacity: '3 T',  route: 'Ward 10, 6 stops',            lat: 16.5210, lng: 80.5020 },
  { id: 'DRV-011', name: 'Deepak Nair',      ward: 'Ward 11', role: 'Compactor Driver',  status: 'checked_in', checkIn: '07:45', trips: 2, completion: 60, phone: '+91 94400 11211', truckNo: 'AP 39 AB 1111', truckType: 'Compactor Truck',  capacity: '8 T',  route: 'Ward 11, 9 stops',            lat: 16.5070, lng: 80.5040 },
  { id: 'DRV-012', name: 'Harish Goud',      ward: 'Ward 12', role: 'Tipper Driver',     status: 'absent',     checkIn: '—',     trips: 0, completion: 0,  phone: '+91 94400 11212', truckNo: 'AP 39 AB 1212', truckType: 'Tipper Truck',     capacity: '6 T',  route: 'Ward 12 (reassigned)',         lat: 16.5310, lng: 80.5130 },
  { id: 'DRV-013', name: 'Santosh Kumar',    ward: 'Ward 13', role: 'Compactor Driver',  status: 'on_duty',    checkIn: '06:00', trips: 5, completion: 98, phone: '+91 94400 11213', truckNo: 'AP 39 AB 1313', truckType: 'Compactor Truck',  capacity: '8 T',  route: 'Ward 13–14, 12 stops',        lat: 16.5190, lng: 80.4950 },
  { id: 'DRV-014', name: 'Ramesh Chandra',   ward: 'Ward 14', role: 'Dumper Driver',     status: 'on_duty',    checkIn: '06:35', trips: 3, completion: 85, phone: '+91 94400 11214', truckNo: 'AP 39 AB 1414', truckType: 'Dumper Truck',     capacity: '10 T', route: 'Ward 14, 7 stops',            lat: 16.5050, lng: 80.5070 },
  { id: 'DRV-015', name: 'Praveen Reddy',    ward: 'Ward 15', role: 'Mini-Truck Driver', status: 'on_duty',    checkIn: '06:22', trips: 6, completion: 90, phone: '+91 94400 11215', truckNo: 'AP 39 AB 1515', truckType: 'Mini Truck',       capacity: '3 T',  route: 'Ward 15, 6 stops',            lat: 16.5270, lng: 80.5200 },
  { id: 'DRV-016', name: 'Mahesh Yadav',     ward: 'Ward 16', role: 'Compactor Driver',  status: 'on_duty',    checkIn: '06:14', trips: 4, completion: 82, phone: '+91 94400 11216', truckNo: 'AP 39 AB 1616', truckType: 'Compactor Truck',  capacity: '8 T',  route: 'Ward 16–17, 10 stops',        lat: 16.5380, lng: 80.4990 },
  { id: 'DRV-017', name: 'Kiran Babu',       ward: 'Ward 17', role: 'Tipper Driver',     status: 'on_duty',    checkIn: '06:40', trips: 4, completion: 79, phone: '+91 94400 11217', truckNo: 'AP 39 AB 1717', truckType: 'Tipper Truck',     capacity: '6 T',  route: 'Ward 17, 9 stops',            lat: 16.5100, lng: 80.5120 },
  { id: 'DRV-018', name: 'Sai Prasad',       ward: 'Ward 18', role: 'Compactor Driver',  status: 'absent',     checkIn: '—',     trips: 0, completion: 0,  phone: '+91 94400 11218', truckNo: 'AP 39 AB 1818', truckType: 'Compactor Truck',  capacity: '8 T',  route: 'Ward 18 (reassigned)',         lat: 16.5230, lng: 80.4930 },
  { id: 'DRV-019', name: 'Nagaraju P.',      ward: 'Ward 19', role: 'Dumper Driver',     status: 'on_duty',    checkIn: '06:07', trips: 3, completion: 94, phone: '+91 94400 11219', truckNo: 'AP 39 AB 1919', truckType: 'Dumper Truck',     capacity: '10 T', route: 'Ward 19–20, 8 stops',         lat: 16.5160, lng: 80.5180 },
  { id: 'DRV-020', name: 'Chandra Sekhar',   ward: 'Ward 20', role: 'Mini-Truck Driver', status: 'checked_in', checkIn: '08:00', trips: 2, completion: 55, phone: '+91 94400 11220', truckNo: 'AP 39 AB 2020', truckType: 'Mini Truck',       capacity: '3 T',  route: 'Ward 20, 5 stops',            lat: 16.5340, lng: 80.5160 },
  { id: 'DRV-021', name: 'Vijay Kumar',      ward: 'Ward 21', role: 'Compactor Driver',  status: 'on_duty',    checkIn: '06:16', trips: 5, completion: 87, phone: '+91 94400 11221', truckNo: 'AP 39 AB 2121', truckType: 'Compactor Truck',  capacity: '8 T',  route: 'Ward 21, 10 stops',           lat: 16.5080, lng: 80.4960 },
  { id: 'DRV-022', name: 'Balaji Rao',       ward: 'Ward 22', role: 'Tipper Driver',     status: 'on_duty',    checkIn: '06:30', trips: 4, completion: 91, phone: '+91 94400 11222', truckNo: 'AP 39 AB 2222', truckType: 'Tipper Truck',     capacity: '6 T',  route: 'Ward 22, 8 stops',            lat: 16.5200, lng: 80.5080 },
];

// ── Derived counts (used by Executive Overview KPIs + Fleet header) ───────
export const MASTER_SUMMARY = {
  total:      MASTER_DRIVERS.length,
  onDuty:     MASTER_DRIVERS.filter(d => d.status === 'on_duty').length,
  checkedIn:  MASTER_DRIVERS.filter(d => d.status === 'checked_in').length,
  absent:     MASTER_DRIVERS.filter(d => d.status === 'absent').length,
};

// ── Map WorkforceDrivers status strings → StaffAttendance status strings ──
export const STATUS_LABEL = {
  on_duty:    'On Duty',
  checked_in: 'Checked In',
  absent:     'Absent / No Signal',
};

// ── Build the shape expected by StaffAttendance (API fallback) ────────────
export function buildAttendanceFallback() {
  const now = Date.now();
  const records = MASTER_DRIVERS.map((d, i) => {
    const minsAgo = d.status === 'absent' ? 480 + i * 12 : d.status === 'checked_in' ? 60 + i * 5 : i * 3;
    return {
      vehicleId:        i + 1,          // numeric, matches DB id sequence
      driverId:         d.id,
      driverName:       d.name,
      registrationNo:   d.truckNo,
      truckType:        d.truckType,
      ward:             d.ward,
      role:             d.role,
      phone:            d.phone,
      checkIn:          d.checkIn,
      trips:            d.trips,
      completion:       d.completion,
      vehicleStatus:    d.status === 'on_duty' ? 'active' : d.status === 'checked_in' ? 'idle' : 'offline',
      attendanceStatus: STATUS_LABEL[d.status],
      lastGpsPing:      new Date(now - minsAgo * 60000).toISOString(),
      minsSincePing:    minsAgo,
      lat:              d.lat,
      lng:              d.lng,
      speedKmph:        d.status === 'on_duty' ? parseFloat((15 + Math.random() * 25).toFixed(1)) : 0,
    };
  });

  const summary = {
    total:     records.length,
    onDuty:    records.filter(r => r.attendanceStatus === 'On Duty').length,
    checkedIn: records.filter(r => r.attendanceStatus === 'Checked In').length,
    absent:    records.filter(r => r.attendanceStatus === 'Absent / No Signal').length,
  };

  return {
    date:      new Date().toISOString().slice(0, 10),
    summary,
    records,
    simulated: true,
  };
}
