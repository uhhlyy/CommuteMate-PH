export interface Route {
  id: string;
  userId: string;
  from: string;
  to: string;
  steps: RouteStep[];
  totalFare: number;
  trafficStatus: 'Light' | 'Moderate' | 'Heavy';
  createdAt: Date;
}

export interface RouteStep {
  mode: 'Jeep' | 'Bus' | 'Train' | 'Tricycle' | 'Walk';
  description: string;
  fare?: number;
}

export interface AIUpdate {
  id: string;
  userId: string;
  recipient: string;
  situation: string;
  tone: string;
  message: string;
  createdAt: Date;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  savedRoutesCount: number;
}
