import { MainTemplate } from '@/components/templates/MainTemplate/MainTemplate';
import { NotificationsList } from '@/components/organisms/NotificationsList/NotificationsList';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';

export default function NotificationsScreen() {
  return (
    <MainTemplate>
      <GlobalHeader title="Notifications" showSearch={false} />
      <NotificationsList />
    </MainTemplate>
  );
}
