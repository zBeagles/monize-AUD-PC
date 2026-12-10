import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { act, render, screen } from '@/test/render';
import { AppShell } from './AppShell';
import { sharedExpensesApi } from '@/lib/shared-expenses';
import { useHelpStore } from '@/store/helpStore';

vi.mock('@/lib/shared-expenses', () => ({ sharedExpensesApi: { review: vi.fn() } }));

// Mock next/navigation
let mockPathname = '/dashboard';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => mockPathname,
}));

// Mock AppHeader to isolate AppShell testing
vi.mock('./AppHeader', () => ({
  AppHeader: () => <div data-testid="app-header">AppHeader</div>,
}));

// Mock BackendDownBanner
vi.mock('./BackendDownBanner', () => ({
  BackendDownBanner: (props: any) => (
    <div data-testid="backend-down-banner" data-https-active={props.httpsHeadersActive}>BackendDownBanner</div>
  ),
}));

// Mock HttpWarningBanner
vi.mock('./HttpWarningBanner', () => ({
  HttpWarningBanner: (props: any) => (
    <div data-testid="http-warning-banner" data-https-active={props.httpsHeadersActive}>HttpWarningBanner</div>
  ),
}));

vi.mock('./UpdateAvailableBanner', () => ({
  UpdateAvailableBanner: () => (
    <div data-testid="update-available-banner">UpdateAvailableBanner</div>
  ),
}));

vi.mock('./WeakJwtSecretBanner', () => ({
  WeakJwtSecretBanner: () => (
    <div data-testid="weak-jwt-secret-banner">WeakJwtSecretBanner</div>
  ),
}));

describe('AppShell', () => {
  it.each(['/dashboard', '/accounts', '/transactions', '/budgets', '/reports', '/net-worth'])(
    'does not fetch private review data or add a review notice on %s', async (pathname) => {
      vi.mocked(sharedExpensesApi.review).mockClear();
      mockPathname = pathname;
      await act(async () => render(<AppShell><p>Content</p></AppShell>));
      expect(sharedExpensesApi.review).not.toHaveBeenCalled();
      expect(screen.queryByText('No changes to accepted entries need review.')).not.toBeInTheDocument();
    },
  );

  it('mounts the weak JWT_SECRET banner on app pages but not on auth routes', () => {
    mockPathname = '/dashboard';
    const { unmount } = render(<AppShell><p>Content</p></AppShell>);
    expect(screen.getByTestId('weak-jwt-secret-banner')).toBeInTheDocument();
    expect(screen.queryByText('No changes to accepted entries need review.')).not.toBeInTheDocument();
    unmount();

    mockPathname = '/login';
    render(<AppShell><p>Content</p></AppShell>);
    expect(screen.queryByTestId('weak-jwt-secret-banner')).not.toBeInTheDocument();
    expect(screen.queryByText('No changes to accepted entries need review.')).not.toBeInTheDocument();
  });

  it('renders AppHeader and children on app pages', () => {
    mockPathname = '/dashboard';
    render(<AppShell><p>Dashboard content</p></AppShell>);
    expect(screen.getByTestId('app-header')).toBeInTheDocument();
    expect(screen.getByText('Dashboard content')).toBeInTheDocument();
  });

  it('renders only children on auth routes (no header)', () => {
    mockPathname = '/login';
    render(<AppShell><p>Login form</p></AppShell>);
    expect(screen.getByText('Login form')).toBeInTheDocument();
    expect(screen.queryByTestId('app-header')).not.toBeInTheDocument();
  });

  it('treats /register as an auth route', () => {
    mockPathname = '/register';
    render(<AppShell><p>Register form</p></AppShell>);
    expect(screen.queryByTestId('app-header')).not.toBeInTheDocument();
  });

  it('treats /forgot-password as an auth route', () => {
    mockPathname = '/forgot-password';
    render(<AppShell><p>Forgot password</p></AppShell>);
    expect(screen.queryByTestId('app-header')).not.toBeInTheDocument();
  });

  it('makes room beside the page for the docked help panel on a wide screen, as wide as the variable says', () => {
    mockPathname = '/budgets';
    useHelpStore.setState(useHelpStore.getInitialState(), true);
    const { container, unmount } = render(<AppShell><p>Content</p></AppShell>);
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).not.toContain('xl:pr-');

    act(() => useHelpStore.getState().openAt({ page: 'budgets' }));
    // The class is a literal so Tailwind can see it; the width it reads is the
    // panel's own variable (HelpPanel.test.tsx covers what writes it), and the
    // shell measures and sets nothing itself.
    expect(wrapper.className).toContain('xl:pr-(--help-panel-width)');
    expect(wrapper.getAttribute('style')).toBeNull();

    act(() => useHelpStore.getState().setExpanded(true));
    expect(wrapper.className).not.toContain('xl:pr-');
    unmount();
    act(() => useHelpStore.getState().close());
  });

  it('drops an open help panel on the sign-in screens', () => {
    mockPathname = '/login';
    useHelpStore.setState(useHelpStore.getInitialState(), true);
    useHelpStore.getState().openAt({ page: 'budgets' });
    useHelpStore.getState().setPinned(true);
    render(<AppShell><p>Login form</p></AppShell>);
    expect(useHelpStore.getState().open).toBe(false);
  });

  it('wraps content in overflow-x-clip container on app pages', () => {
    mockPathname = '/accounts';
    const { container } = render(<AppShell><p>Content</p></AppShell>);
    const wrapper = container.firstChild as HTMLElement;
    // Must use overflow-x-clip (not overflow-x-hidden) to preserve
    // position:sticky and IntersectionObserver viewport behavior
    expect(wrapper.className).toContain('overflow-x-clip');
    expect(wrapper.className).not.toContain('overflow-x-hidden');
  });

  it('spells overflow-x-clip as a token Tailwind can find in the source', () => {
    // Tailwind generates a utility only for a class it finds as a whole token
    // in the source. Glued to a template expression (`overflow-x-clip${...}`)
    // it is never generated: the element carries the class name, the test
    // above still passes, and the header's overflow scrolls the page sideways.
    const source = readFileSync(join(__dirname, 'AppShell.tsx'), 'utf-8');
    expect(source).toMatch(/overflow-x-clip(?=['"`\s])/);
    expect(source).not.toMatch(/overflow-x-clip\$\{/);
  });

  it('spells the help panel push as a whole token Tailwind can find in the source', () => {
    // The className assertion above cannot tell a class Tailwind generated from
    // one it never saw; the E2E resize step reads the computed padding. This is
    // the cheap half: the token is whole, and no template expression touches it.
    const source = readFileSync(join(__dirname, 'AppShell.tsx'), 'utf-8');
    expect(source).toMatch(/'xl:pr-\(--help-panel-width\)'/);
    expect(source).not.toMatch(/xl:pr-\(--help-panel-width\)\$\{/);
  });

  it('renders BackendDownBanner on app pages', () => {
    mockPathname = '/dashboard';
    render(<AppShell><p>Content</p></AppShell>);
    expect(screen.getByTestId('backend-down-banner')).toBeInTheDocument();
  });

  it('renders BackendDownBanner on auth routes', () => {
    mockPathname = '/login';
    render(<AppShell><p>Login form</p></AppShell>);
    expect(screen.getByTestId('backend-down-banner')).toBeInTheDocument();
  });

  it('renders HttpWarningBanner on app pages', () => {
    mockPathname = '/dashboard';
    render(<AppShell><p>Content</p></AppShell>);
    expect(screen.getByTestId('http-warning-banner')).toBeInTheDocument();
  });

  it('renders HttpWarningBanner on auth routes', () => {
    mockPathname = '/login';
    render(<AppShell><p>Login form</p></AppShell>);
    expect(screen.getByTestId('http-warning-banner')).toBeInTheDocument();
  });

  it('passes httpsHeadersActive to banners', () => {
    mockPathname = '/dashboard';
    render(<AppShell httpsHeadersActive={true}><p>Content</p></AppShell>);
    expect(screen.getByTestId('backend-down-banner')).toHaveAttribute('data-https-active', 'true');
    expect(screen.getByTestId('http-warning-banner')).toHaveAttribute('data-https-active', 'true');
  });

  it('defaults httpsHeadersActive to false', () => {
    mockPathname = '/dashboard';
    render(<AppShell><p>Content</p></AppShell>);
    expect(screen.getByTestId('backend-down-banner')).toHaveAttribute('data-https-active', 'false');
    expect(screen.getByTestId('http-warning-banner')).toHaveAttribute('data-https-active', 'false');
  });
});
