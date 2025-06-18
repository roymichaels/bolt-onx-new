import { MainTemplate } from '@/components/templates/MainTemplate/MainTemplate';
import { NotificationsList } from '@/components/organisms/NotificationsList/NotificationsList';

export default function NotificationsScreen() {
  return (
    <MainTemplate>
      <NotificationsList />
    </MainTemplate>
  );
}
