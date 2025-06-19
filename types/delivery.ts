export interface LocationCoordinates {
  latitude: number;
  longitude: number;
}

export interface DriverInfo {
  id: string;
  userId: string;
  vehicleType: string;
  isAvailable: boolean;
  createdAt: string;
  location?: LocationCoordinates;
}

export interface DeliveryAssignment {
  orderId: string;
  driverId: string;
  assignedAt: string;
}
