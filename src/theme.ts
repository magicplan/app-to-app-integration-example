import { Platform } from 'react-native';

export const palette = {
  ink: '#1F2A2D',
  spruce: '#18352D',
  moss: '#2F5D50',
  clay: '#C46E35',
  clayDeep: '#A55724',
  cloud: '#F3F5F2',
  sand: '#E2E8E2',
  mist: '#E5EEEA',
  smoke: '#6B7672',
  border: '#D7E0DA',
  success: '#2F8B57',
  warning: '#CC8B2E',
  danger: '#B34C39',
  surface: '#FFFFFF',
};

export const spacing = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  xxl: 36,
};

export const radii = {
  sm: 12,
  md: 18,
  lg: 26,
  pill: 999,
};

export const fonts = {
  display: 'AvenirNext-Bold',
  heading: 'AvenirNext-DemiBold',
  body: 'AvenirNext-Regular',
  bodyBold: 'AvenirNext-Medium',
  mono: 'Menlo-Regular',
};

export const shadow = Platform.select({
  ios: {
    shadowColor: '#15211E',
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 10,
    },
  },
  default: {
    elevation: 2,
  },
});
