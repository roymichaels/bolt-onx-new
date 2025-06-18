import { useEffect, useState } from 'react';
import { useGlobalState } from './useGlobalState';
import { Notification } from '@/types';
import { NotificationService } from '@/services/notifications/NotificationService';
import { gun } from '@/services/gun';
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
    load();
    const listener = gun
      .get('onx_notifications')
      .get(currentUser.username)
      .map()
      .on((data, id) => {
        if (!data) return;
        setNotifications(prev => {
          const filtered = prev.filter(n => n.id !== id);
          return [{ ...data, id }, ...filtered].sort((a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });
        if (!data.isRead) {
          setUnreadCount(prev => prev + 1);
        }
      });
    return () => {
      listener.off();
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
