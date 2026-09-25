// Interface normalisée GPS — agnostique du fournisseur
export interface GPSEventNormalized {
  trackerId: string;
  latitude: number;
  longitude: number;
  speed?: number;       // km/h
  heading?: number;     // 0-360
  odometer?: number;    // km
  ignition?: boolean;
  battery?: number;     // volts
  recordedAt: string;   // ISO 8601
}

export enum TrackerStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  DISCONNECTED = 'DISCONNECTED',
}

export enum AlertSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL',
}
