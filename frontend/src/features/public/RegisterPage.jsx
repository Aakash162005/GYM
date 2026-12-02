import { ArrowLeft, ArrowUpRight, CheckCircle2, CreditCard, Dumbbell } from "lucide-react";
import { useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { formatMoney, todayLocalDate, unwrapList } from "../../api/format.js";
import { getApiError, makeIdempotencyKey } from "../../api/http.js";
import { authApi, paymentApi, publicApi, registrationApi } from "../../api/services.js";
import { AsyncState } from "../../components/ui/AsyncState.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { FormField } from "../../components/ui/FormField.jsx";
import { useResource } from "../../hooks/useResource.js";
import { useAuth } from "../../context/AuthContext.jsx";

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const [values, setValues] = useState({ fullName: "", mobileNumber: "", password: "" });
  const [accountCreated, setAccountCreated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (user && !accountCreated) {
    return <Navigate to={user.user?.role === "member" ? "/member" : "/admin"} replace />;
  }

  function update(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (!accountCreated) {
        await authApi.register({
          fullName: values.fullName.trim(),
          mobileNumber: values.mobileNumber.trim(),
          password: values.password,
        });
        setAccountCreated(true);
      }
      await login(`+91${values.mobileNumber.trim()}`, values.password);
      const planId = searchParams.get("planId");
      navigate(
        planId ? `/member/apply?planId=${encodeURIComponent(planId)}` : "/member",
        { replace: true },
      );
    } catch (requestError) {
      const details = getApiError(requestError);
      setError(
        details.code === "ACCOUNT_EXISTS"
          ? "An account already uses this mobile number. Sign in to continue."
          : details.message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dark-subpage pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1040px]">
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#B7B7B7] hover:text-white mb-5"
          >
            <ArrowLeft size={15} /> Back to SmartGym
          </Link>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35] mb-2">
            Create Your Account
          </p>
          <h1 className="heading-athletic section-heading text-white">
            START WITH <span className="text-[#E21D35]">THE ESSENTIALS.</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#B7B7B7]">
            Sign up with your name, mobile number, and password. Membership details are handled
            separately after signup.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form className="lg:col-span-7 surface-card space-y-5" onSubmit={submit}>
            <div>
              <h2 className="font-display text-xl font-bold uppercase text-white">Your Account</h2>
              <p className="text-xs text-[#B7B7B7]">Only these three details are required.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Full name"
                name="fullName"
                autoComplete="name"
                value={values.fullName}
                onChange={update}
                required
                minLength={2}
                maxLength={120}
              />
              <FormField
                label="Mobile number"
                name="mobileNumber"
                type="tel"
                autoComplete="tel-national"
                inputMode="numeric"
                placeholder="1234567890"
                value={values.mobileNumber}
                onChange={update}
                required
                pattern="[0-9]{10}"
                maxLength={10}
                title="Enter exactly 10 digits."
              />
            </div>
            <FormField
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={values.password}
              onChange={update}
              required
              minLength={12}
              maxLength={128}
              hint="Use at least 12 characters."
            />
            {accountCreated && (
              <p className="inline-notice" role="status">
                Your account was created. Sign-in could not be completed yet; try again or{" "}
                <Link to="/login" className="text-[#E21D35] underline">
                  sign in
                </Link>
                .
              </p>
            )}
            {error && (
              <div className="form-alert" role="alert">
                {error}
              </div>
            )}
            <Button type="submit" className="button-primary button-full" busy={busy}>
              {accountCreated ? "Continue" : "Create account"} <ArrowUpRight size={16} />
            </Button>
          </form>

          <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#151515] p-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35]">
              Next Steps
            </p>
            <h2 className="heading-athletic text-2xl text-white">
              ONE STEP <span className="text-[#E21D35]">AT A TIME.</span>
            </h2>
            <div className="space-y-4 text-sm">
              <div>
                <strong className="text-white block">1. Create your account</strong>
                <p className="text-xs text-[#B7B7B7] mt-0.5">
                  Only your name, mobile number, and password.
                </p>
              </div>
              <div>
                <strong className="text-white block">2. Apply for membership</strong>
                <p className="text-xs text-[#B7B7B7] mt-0.5">
                  Choose your plan and joining details after signing in.
                </p>
              </div>
              <div>
                <strong className="text-white block">3. Team review</strong>
                <p className="text-xs text-[#B7B7B7] mt-0.5">
                  Staff approve every membership request.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

let checkoutScript;
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(true);
  if (!checkoutScript) {
    checkoutScript = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(Boolean(window.Razorpay));
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }
  return checkoutScript;
}

export function MembershipApplicationPage() {
  const [searchParams] = useSearchParams();
  const plansResource = useResource(() => publicApi.plans(), []);
  const plans = unwrapList(plansResource.data);
  const [values, setValues] = useState({
    planId: searchParams.get("planId") || "",
    joiningDate: todayLocalDate(),
    paymentPreference: "online",
    whatsappConsent: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [paymentMessage, setPaymentMessage] = useState("");
  const registrationKey = useRef(makeIdempotencyKey());
  const orderKey = useRef("");

  function update(event) {
    const { name, value, checked, type } = event.target;
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }

  async function continueCheckout(registration) {
    setError("");
    setPaymentMessage("");
    setBusy(true);
    try {
      const key = orderKey.current || (orderKey.current = makeIdempotencyKey());
      const response = await paymentApi.createOrder(registration.id, key);
      const order = response?.data;
      if (!order?.orderId || !order?.keyId) {
        throw new Error("The payment service did not return a usable checkout order.");
      }
      const loaded = await loadRazorpay();
      if (!loaded) throw new Error("Razorpay Checkout could not be loaded. Please try again.");
      setPaymentOrder(order);
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency || "INR",
        name: "SmartGym",
        description: "Membership registration",
        order_id: order.orderId,
        theme: { color: "#E21D35" },
        handler: () => {
          setPaymentMessage(
            "Payment details were submitted to the provider. Confirmation will appear after the server verifies the payment.",
          );
        },
        modal: {
          ondismiss: () =>
            setPaymentMessage(
              "Checkout closed. Your registration remains pending review; payment can be retried here.",
            ),
        },
      });
      checkout.open();
    } catch (requestError) {
      setError(getApiError(requestError).message);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!values.planId) {
      setError("Choose a membership plan before continuing.");
      return;
    }
    setBusy(true);
    try {
      const response = await registrationApi.submit(
        {
          planId: values.planId,
          joiningDate: values.joiningDate,
          paymentPreference: values.paymentPreference,
          whatsappConsent: values.whatsappConsent,
        },
        registrationKey.current,
      );
      const payload = response?.data;
      if (!payload?.registration?.id) {
        throw new Error("The registration service returned an incomplete response.");
      }
      setResult(payload);
    } catch (requestError) {
      const details = getApiError(requestError);
      setError(details.message);
    } finally {
      setBusy(false);
    }
  }

  const selectedPlan = plans.find((plan) => plan.id === values.planId);
  const payment = result?.payment;

  if (result) {
    return (
      <div className="portal-page-scope p-6">
        <div className="max-w-xl mx-auto bg-white rounded-2xl p-8 border border-[#e4e9dd]">
          <div className="w-12 h-12 rounded-xl bg-[#fdebed] text-[#e21d35] grid place-items-center mb-5">
            <CheckCircle2 size={26} />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#778071] mb-2">
            REQUEST RECEIVED
          </p>
          <h1 className="text-3xl font-bold text-[#182018] mb-3">
            Your next chapter is in motion.
          </h1>
          <p className="text-sm text-[#5f685a] mb-5">
            Your registration is <strong>pending staff approval</strong>. A payment—if required—does
            not activate your membership.
          </p>
          <div className="rounded-xl bg-[#f6f7f3] p-4 space-y-2 text-xs mb-5">
            <div className="flex justify-between">
              <span>Registration status</span>
              <strong>Pending review</strong>
            </div>
            <div className="flex justify-between">
              <span>Joining date</span>
              <strong>{result.registration.joiningDate}</strong>
            </div>
            <div className="flex justify-between">
              <span>Payment status</span>
              <strong>{payment?.status || "Not required"}</strong>
            </div>
            {payment && (
              <div className="flex justify-between">
                <span>Amount due</span>
                <strong>{formatMoney(payment.amountDuePaise, payment.currency)}</strong>
              </div>
            )}
          </div>
          {payment && values.paymentPreference === "online" && (
            <div className="mb-5 space-y-2">
              <Button onClick={() => continueCheckout(result.registration)} busy={busy}>
                <CreditCard size={16} />{" "}
                {paymentOrder ? "Retry online payment" : "Continue to online payment"}
              </Button>
              {error && (
                <div className="form-alert" role="alert">
                  {error}
                </div>
              )}
              {paymentMessage && (
                <p className="inline-notice" role="status">
                  {paymentMessage}
                </p>
              )}
            </div>
          )}
          <Link className="button button-dark" to="/member">
            Go to member portal <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="portal-page-scope p-6">
      <div className="max-w-3xl mx-auto">
        <Link to="/plans" className="inline-flex items-center gap-2 text-xs font-semibold mb-4">
          <ArrowLeft size={15} /> Browse plans
        </Link>
        <h1 className="text-3xl font-bold text-[#182018] mb-2">Choose your membership</h1>
        <p className="text-sm text-[#65705f] mb-6">
          Select a published plan and a joining date for staff review.
        </p>
        <form className="surface-card space-y-5" onSubmit={submit}>
          <AsyncState
            loading={plansResource.loading}
            error={plansResource.error}
            empty={!plansResource.loading && !plansResource.error && plans.length === 0}
            onRetry={plansResource.reload}
            emptyText="No published plans are available at the moment."
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                as="select"
                label="Membership plan"
                name="planId"
                value={values.planId}
                onChange={update}
                required
              >
                <option value="">Select a plan</option>
                {plans.map((plan) => (
                  <option value={plan.id} key={plan.id}>
                    {plan.name} · {formatMoney(plan.pricePaise, plan.currency)}
                  </option>
                ))}
              </FormField>
              <FormField
                label="Joining date"
                name="joiningDate"
                type="date"
                min={todayLocalDate()}
                value={values.joiningDate}
                onChange={update}
                required
                hint="Your membership starts only after approval and on this date."
              />
            </div>
            {selectedPlan && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#f2f5ed] text-xs">
                <Dumbbell size={17} />
                <span>
                  <strong>{selectedPlan.name}</strong> · {selectedPlan.durationDays} days ·{" "}
                  {formatMoney(selectedPlan.pricePaise, selectedPlan.currency)}
                </span>
              </div>
            )}
          </AsyncState>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#e3e8df] cursor-pointer text-xs">
              <input
                type="radio"
                name="paymentPreference"
                value="online"
                checked={values.paymentPreference === "online"}
                onChange={update}
              />
              <span>
                <strong className="block">Pay online</strong>
                Continue to secure checkout after submitting.
              </span>
            </label>
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#e3e8df] cursor-pointer text-xs">
              <input
                type="radio"
                name="paymentPreference"
                value="offline"
                checked={values.paymentPreference === "offline"}
                onChange={update}
              />
              <span>
                <strong className="block">Pay at the gym</strong>
                Settle with staff in person.
              </span>
            </label>
          </div>

          <label className="flex items-start gap-2 text-xs text-[#555]">
            <input
              type="checkbox"
              name="whatsappConsent"
              checked={values.whatsappConsent}
              onChange={update}
            />
            <span>
              I agree to receive gym updates by WhatsApp. This is optional and I can change my
              consent later.
            </span>
          </label>

          {error && (
            <div className="form-alert" role="alert">
              {error}
            </div>
          )}

          <Button type="submit" className="button-dark button-full" busy={busy}>
            Submit membership application <ArrowUpRight size={16} />
          </Button>
        </form>
      </div>
    </div>
  );
}
