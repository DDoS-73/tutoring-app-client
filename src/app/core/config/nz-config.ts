import { importProvidersFrom } from '@angular/core';
import {
  ArrowRightOutline,
  BarChartOutline,
  CalendarOutline,
  ContainerOutline,
  CreditCardOutline,
  DeleteOutline,
  DownOutline,
  EyeInvisibleOutline,
  EyeOutline,
  LeftOutline,
  LoadingOutline,
  LockOutline,
  LogoutOutline,
  MailOutline,
  MenuOutline,
  EllipsisOutline,
  HolderOutline,
  IdcardOutline,
  PlusOutline,
  ReloadOutline,
  RightOutline,
  SettingOutline,
  TeamOutline,
  UserOutline,
} from '@ant-design/icons-angular/icons';
import { uk } from 'date-fns/locale/uk';
import { NzConfig, provideNzConfig } from 'ng-zorro-antd/core/config';
import { provideNzDateFnsAdapter } from 'ng-zorro-antd/core/time';
import { NZ_ICONS } from 'ng-zorro-antd/icon';
import { NzModalModule } from 'ng-zorro-antd/modal';

// Read once at startup by pointer type, so rotating a phone doesn't move the messages.
const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;

const nzConfig: NzConfig = {
  notification: {
    ...(isTouchDevice
      ? { nzPlacement: 'top', nzTop: 'calc(env(safe-area-inset-top) + 10px)' }
      : { nzPlacement: 'bottom', nzBottom: '10px' }),
    nzMaxStack: 3,
    nzDuration: 4500,
    nzPauseOnHover: true,
  },
};

export default [
  provideNzConfig(nzConfig),
  importProvidersFrom(NzModalModule),
  provideNzDateFnsAdapter({
    locale: uk,
    firstDayOfWeek: 1, // Monday
  }),
  {
    provide: NZ_ICONS,
    useValue: [
      LoadingOutline,
      LeftOutline,
      RightOutline,
      CalendarOutline,
      DownOutline,
      PlusOutline,
      UserOutline,
      SettingOutline,
      LogoutOutline,
      DeleteOutline,
      TeamOutline,
      IdcardOutline,
      CreditCardOutline,
      BarChartOutline,
      ContainerOutline,
      MailOutline,
      LockOutline,
      EyeOutline,
      EyeInvisibleOutline,
      ArrowRightOutline,
      ReloadOutline,
      MenuOutline,
      HolderOutline,
      EllipsisOutline,
    ],
  },
];
