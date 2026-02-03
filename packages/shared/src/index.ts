export const COLLAB_CONFIG = {
  PORT: 3003,
  WS_URL: 'ws://localhost:3003',
  ROOM: 'enterprise-collab-v1',
};

export const USER_COLORS = ['#958DF1', '#F98181', '#FBBC88', '#FAF594'];

export interface CollabUser {
  name: string;
  color: string;
}