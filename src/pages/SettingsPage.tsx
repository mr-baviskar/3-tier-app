import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Loader2,
  LogOut,
  MonitorSmartphone,
  Palette,
  ShieldAlert,
  Timer,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip } from '@/components/ui/tooltip';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar } from '@/components/common/Avatar';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { DemoModeBanner } from '@/components/auth/DemoModeBanner';
import { useAuth } from '@/lib/auth';
import { useAppStore, type Theme } from '@/store/useAppStore';
import { fieldErrors, profileSchema } from '@/lib/validation';
import { cn } from '@/lib/utils';

const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

/** Idle sign-out options. `0` disables the timer. */
const TIMEOUT_OPTIONS: { value: string; label: string }[] = [
  { value: '0', label: 'Never' },
  { value: '15', label: 'After 15 minutes' },
  { value: '30', label: 'After 30 minutes' },
  { value: '60', label: 'After 1 hour' },
  { value: '120', label: 'After 2 hours' },
];

export default function SettingsPage() {
  const { user, mode, signOut, signOutEverywhere, updateProfile, deleteAccount, sendPasswordReset } = useAuth();
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const sessionTimeoutMin = useAppStore((s) => s.sessionTimeoutMin);
  const setSessionTimeoutMin = useAppStore((s) => s.setSessionTimeoutMin);
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  /** Which sign-out action the user is confirming, if any. */
  const [signOutConfirm, setSignOutConfirm] = useState<null | 'one' | 'all'>(null);

  useEffect(() => {
    document.title = 'Settings · Three-Tier Console';
  }, []);

  // The stored name is the baseline the form compares against, so "Save" is
  // only ever enabled when there is a real, valid change to write.
  const storedName = (user?.fullName ?? '').trim();
  const trimmedName = fullName.trim();
  const dirty = trimmedName !== storedName;
  const nameValid = profileSchema.shape.fullName.safeParse(fullName).success;

  /** Inline validation for a single field, run on blur and (after first blur) on change. */
  function checkName(value: string) {
    const result = profileSchema.shape.fullName.safeParse(value);
    setErrors((prev) => ({ ...prev, fullName: result.success ? '' : result.error.issues[0].message }));
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    const parsed = profileSchema.safeParse({ fullName });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await updateProfile({ fullName: parsed.data.fullName });
      setFullName(parsed.data.fullName);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update profile');
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    setDeleting(true);
    try {
      await deleteAccount();
      toast.success('Account deleted');
      navigate('/welcome', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete the account');
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  async function onSignOut() {
    await signOut();
    toast.success('Signed out');
    navigate('/login', { replace: true });
  }

  async function onSignOutEverywhere() {
    setSigningOutAll(true);
    try {
      await signOutEverywhere();
      toast.success('Signed out of all devices');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not sign out other devices');
    } finally {
      setSigningOutAll(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage your profile, appearance and account." />
      <DemoModeBanner />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Avatar name={user?.fullName} email={user?.email} src={user?.avatarUrl} size={44} />
            <div className="flex flex-col gap-1">
              <CardTitle className="flex items-center gap-2">
                <UserRound className="h-4 w-4 text-brand" /> Profile
              </CardTitle>
              <CardDescription>Your display name and email.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSave} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="fullName" label="Full name" required error={errors.fullName}>
                <Input
                  id="fullName"
                  name="fullName"
                  autoComplete="name"
                  spellCheck={false}
                  placeholder="Ada Lovelace"
                  value={fullName}
                  maxLength={80}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (touched) checkName(e.target.value);
                  }}
                  onBlur={() => {
                    setTouched(true);
                    checkName(fullName);
                  }}
                />
              </Field>
              <Field name="email" label="Email" hint={user?.emailVerified ? 'Verified' : 'Not verified'}>
                <Input id="email" name="email" value={user?.email ?? ''} readOnly disabled />
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" disabled={saving || !dirty || !nameValid} aria-busy={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : !dirty ? (
                  <Check className="h-4 w-4" aria-hidden />
                ) : null}
                {saving ? 'Saving…' : dirty ? 'Save changes' : 'Saved'}
              </Button>
              <Badge tone={mode === 'demo' ? 'warning' : 'success'}>
                {mode === 'demo' ? 'Local accounts only' : `Signed in via ${user?.provider ?? 'email'}`}
              </Badge>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-brand" /> Appearance
          </CardTitle>
          <CardDescription>Theme follows your system by default, with no flash on load.</CardDescription>
        </CardHeader>
        <CardContent>
          <div role="group" aria-label="Theme" className="inline-flex rounded-md border border-border p-1">
            {THEMES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setTheme(t.value)}
                aria-pressed={theme === t.value}
                className={cn(
                  'tap-target rounded-sm px-4 py-2 text-sm font-medium transition duration-fast focus-ring',
                  theme === t.value ? 'bg-brand text-brand-fg' : 'text-muted hover:text-fg',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sign-in &amp; security</CardTitle>
          <CardDescription>Manage your password, idle timeout and active sessions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-sm font-medium text-fg">
              <Timer className="h-4 w-4 text-brand" /> Automatic sign-out
            </p>
            <p className="text-sm text-muted">
              Sign out automatically after a period of inactivity. A shorter window is safer on shared
              or unattended devices.
            </p>
            <Select
              value={String(sessionTimeoutMin)}
              onValueChange={(v) => {
                setSessionTimeoutMin(Number(v));
                toast.success(Number(v) === 0 ? 'Idle sign-out disabled' : `Idle sign-out set to ${v} minutes`);
              }}
            >
              <SelectTrigger aria-label="Automatic sign-out after inactivity" className="max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEOUT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border pt-5">
            <Tooltip content="Email a password reset link to your account address">
              <Button
                variant="outline"
                onClick={async () => {
                  if (!user?.email) return;
                  try {
                    await sendPasswordReset(user.email);
                    toast.success('Password reset email sent');
                  } catch {
                    toast.error('Could not send the reset email');
                  }
                }}
              >
                Send password reset
              </Button>
            </Tooltip>
            <Button variant="outline" onClick={() => setSignOutConfirm('one')}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
            <Tooltip content="End your session on every device, not just this one">
              <Button variant="outline" onClick={() => setSignOutConfirm('all')} disabled={signingOutAll}>
                {signingOutAll ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MonitorSmartphone className="h-4 w-4" />
                )}
                Sign out of all devices
              </Button>
            </Tooltip>
          </div>
        </CardContent>
      </Card>

      <Card className="border-danger/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-danger">
            <ShieldAlert className="h-4 w-4" /> Danger zone
          </CardTitle>
          <CardDescription>Deleting your account removes your profile and any stored AWS connection.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tooltip content="Permanently delete your profile and AWS connection">
            <Button variant="danger" onClick={() => setConfirmOpen(true)}>
              Delete account
            </Button>
          </Tooltip>
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogTitle className="text-base font-semibold">Delete your account?</DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted">
            This permanently removes your profile and AWS connection. This cannot be undone.
          </DialogDescription>
          <div className="mt-5 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button variant="danger" onClick={onDelete} disabled={deleting}>
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete account
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={signOutConfirm !== null}
        onOpenChange={(next) => {
          if (!next) setSignOutConfirm(null);
        }}
      >
        <DialogContent>
          <DialogTitle className="text-base font-semibold">
            {signOutConfirm === 'all' ? 'Sign out of all devices?' : 'Sign out?'}
          </DialogTitle>
          <DialogDescription className="mt-1 text-sm text-muted">
            {signOutConfirm === 'all'
              ? 'This ends your session on every device, not just this one. You’ll need to sign in again.'
              : 'You’ll need to sign in again to reach the console.'}
          </DialogDescription>
          <div className="mt-5 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              variant="danger"
              onClick={() => {
                const which = signOutConfirm;
                setSignOutConfirm(null);
                if (which === 'all') void onSignOutEverywhere();
                else if (which === 'one') void onSignOut();
              }}
            >
              {signOutConfirm === 'all' ? 'Sign out of all devices' : 'Sign out'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
