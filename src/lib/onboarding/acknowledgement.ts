export const ONBOARDING_ACK_KEY = 'engineering-lab-onboarding-ack-v1';

export function readOnboardingAcknowledged(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ONBOARDING_ACK_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeOnboardingAcknowledged(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(ONBOARDING_ACK_KEY, '1');
    return true;
  } catch {
    return false;
  }
}
