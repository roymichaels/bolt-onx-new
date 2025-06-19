import { MainTemplate } from '@/components/templates/MainTemplate/MainTemplate';
import { NotificationsList } from '@/components/organisms/NotificationsList/NotificationsList';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import i18n from '@/i18n';

export default function NotificationsScreen() {
  return (
    <MainTemplate>
      <GlobalHeader title={i18n.t('notificationsScreen.title')} showSearch={false} />
      <NotificationsList />
    </MainTemplate>
  );
}
