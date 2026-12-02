import { ArrowLeft, ArrowUpRight, Dumbbell } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getApiError } from "../../api/http.js";
import { FormField } from "../../components/ui/FormField.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const current = await login(identifier.trim(), password);
      const defaultPath = current?.user?.role === "member" ? "/member" : "/admin";
      const requestedPath = location.state?.from?.pathname;
      navigate(requestedPath || defaultPath, { replace: true });
    } catch (requestError) {
      setError(getApiError(requestError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dark-subpage pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <section className="lg:col-span-6 surface-card">
          <Link
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#B7B7B7] hover:text-white mb-6"
            to="/"
          >
            <ArrowLeft size={15} /> Back to SmartGym
          </Link>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35] mb-2">
            Welcome Back
          </p>
          <h1 className="heading-athletic text-3xl sm:text-4xl text-white">
            GOOD TO SEE <span className="text-[#E21D35]">YOU.</span>
          </h1>
          <p className="mt-2 mb-6 text-sm text-[#B7B7B7]">
            Sign in to manage your membership and stay close to your progress.
          </p>
          <form className="space-y-4" onSubmit={submit}>
            <FormField
              label="Email or 10-digit mobile number"
              name="identifier"
              autoComplete="username"
              inputMode="text"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              required
            />
            <FormField
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            {error && (
              <div className="form-alert" role="alert">
                {error}
              </div>
            )}
            <Button type="submit" className="button-primary button-full" busy={busy}>
              Sign in <ArrowUpRight size={16} />
            </Button>
          </form>
          <p className="mt-6 text-center text-xs text-[#B7B7B7]">
            New to SmartGym?{" "}
            <Link to="/register" className="font-semibold text-[#E21D35] hover:underline">
              Create an account <ArrowUpRight size={13} className="inline" />
            </Link>
          </p>
        </section>

        <aside className="hidden lg:flex lg:col-span-6 flex-col justify-center rounded-2xl border border-white/10 bg-[#151515] p-10 min-h-[440px]">
          <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-2xl bg-[#E21D35]/15 text-[#E21D35] border border-[#E21D35]/30">
            <Dumbbell size={40} strokeWidth={1.6} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35] mb-2">
            Your Routine, Reimagined
          </p>
          <h2 className="heading-athletic text-4xl text-white">
            SHOW UP FOR <span className="text-[#E21D35]">WHAT MATTERS.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#B7B7B7] max-w-sm">
            Your membership details, payment history, and next steps—together in one place.
          </p>
        </aside>
      </div>
    </div>
  );
}
