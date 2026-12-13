import type { GameItem } from './games';

export type { GameItem };

export interface UserProfile {
  uid: string;
  email?: string;
  gamertag: string;
  gamertagLower?: string;
  avatar: string;
  bio?: string;
  status: 'Online' | 'Appear offline' | 'Do not disturb' | string;
  role?: 'user' | 'tester' | 'staff' | 'owner' | string;
  score?: number;
  friends?: string[];
  recentGames?: { gameId: string; lastPlayed: number }[];
  currentGame?: { gameId?: string; title: string } | null;
  shareActivity?: boolean;
  verified?: boolean;
  banned?: boolean;
  banReason?: string;
  pin?: string;
  createdAt?: any;
  lastTrophyAt?: any;
  lastActive?: any;
}

export interface FriendRequest {
  id: string;
  fromUid: string;
  fromGamertag: string;
  fromAvatar?: string;
  toUid: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt?: any;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName?: string;
  text: string;
  imageUrl?: string;
  readBy?: string[];
  createdAt?: any;
  editedAt?: any;
}

export interface ActivityItem {
  id: string;
  uid: string;
  gamertag: string;
  avatar?: string;
  type: 'game' | 'online' | 'trophy' | 'achievement' | string;
  details?: string;
  gameTitle?: string;
  gameId?: string;
  points?: number;
  createdAt?: any;
}
