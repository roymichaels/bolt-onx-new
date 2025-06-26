import { useEffect, useState } from 'react';
import { useGlobalState } from './useGlobalState';
import { Notification } from '@/types';
import { NotificationService } from '@/services/notifications/NotificationService';
import { orbitdbService } from '@/services/orbitdb';
import { UserSettingsService } from '@/services/UserSettingsService';
import { NotificationSettings } from '@/types/settings';

export function useNotifications() {
  const { currentUser } = useGlobalState();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<NotificationSettings | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    UserSettingsService.getNotificationSettings(currentUser.username).then(setSettings);
  }, [currentUser]);

  const withinQuietHours = () => {
    if (!settings || !settings.quietHours) return false;
    const hour = new Date().getHours();
    const { start, end } = settings.quietHours;
    if (start <= end) {
      return hour >= start && hour < end;
    }
    return hour >= start || hour < end;
  };

  const shouldDisplay = () => {
    if (!settings) return true;
    if (settings.inApp === false) return false;
    return !withinQuietHours();
  };

  useEffect(() => {
    if (!currentUser) return;
    let feed: any;
    let handler: any;
    const setup = async () => {
      feed = await orbitdbService.openFeed(
        `notifications_${currentUser.username}`,
      );
      handler = () => {
        const entries = feed.iterator({ limit: -1 }).collect();
        const data = entries.map((e: any) => ({ id: e.hash, ...e.payload.value }));
        setNotifications(
          data.sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          ),
        );
        setUnreadCount(data.filter((n: any) => !n.isRead).length);
      };
      feed.events.on('replicated', handler);
      feed.events.on('write', handler);
      handler();
    };
    setup();
    return () => {
      if (feed && handler) {
        feed.events.off('replicated', handler);
        feed.events.off('write', handler);
      }
    };
  }, [currentUser]);

  const load = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const data = await NotificationService.getAll(currentUser.username);
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.isRead).length);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    if (!currentUser) return;
    await NotificationService.markAsRead(currentUser.username, id);
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = async () => {
    if (!currentUser) return;
    await NotificationService.markAllAsRead(currentUser.username);
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const displayCount = shouldDisplay() ? unreadCount : 0;

  return { notifications, unreadCount: displayCount, loading, markAsRead, markAllAsRead };
}
