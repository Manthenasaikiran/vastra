import React, {
  useEffect,
  useState,
} from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  verifyMsg91Token,
  saveLoginSession,
  isAuthenticated,
  getRole,
} from "../api";

// =====================================================
// TYPES
// =====================================================

interface LoginLocationState {
  from?: string;
  mobile?: string;
}

declare global {
  interface Window {
    initSendOTP?: (configuration: Record<string, unknown>) => void;
    sendOtp?: (identifier: string, success?: (data: any) => void, failure?: (error: any) => void) => void;
    retryOtp?: (channel: string | null, success?: (data: any) => void, failure?: (error: any) => void, reqId?: string) => void;
    verifyOtp?: (otp: string | number, success?: (data: any) => void, failure?: (error: any) => void, reqId?: string) => void;
    isCaptchaVerified?: () => boolean;
  }
}

const MSG91_WIDGET_ID = process.env.REACT_APP_MSG91_WIDGET_ID || "";
const MSG91_TOKEN_AUTH = process.env.REACT_APP_MSG91_TOKEN_AUTH || "";
const MSG91_SCRIPT_SRC = "https://verify.msg91.com/otp-provider.js";

// =====================================================
// LOGIN PAGE
// =====================================================

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // =====================================================
  // STATE
  // =====================================================

  const [mobile, setMobile] =
    useState<string>("");

  const [otp, setOtp] =
    useState<string>("");

  const [otpSent, setOtpSent] =
    useState<boolean>(false);

  const [loading, setLoading] =
    useState<boolean>(false);

  const [message, setMessage] =
    useState<string>("");

  const [error, setError] =
    useState<string>("");

  const [seconds, setSeconds] =
    useState<number>(0);

  const [msg91Ready, setMsg91Ready] =
    useState<boolean>(false);

  const [msg91ReqId, setMsg91ReqId] =
    useState<string>("");

  // =====================================================
  // GET LOCATION STATE
  // =====================================================

  const locationState =
    location.state as
      | LoginLocationState
      | null;

  // =====================================================
  // GET RETURN PATH
  // =====================================================

  const getReturnPath = (): string => {
    const from =
      locationState?.from;

    if (
      from &&
      from.startsWith("/") &&
      !from.startsWith("//")
    ) {
      return from;
    }

    return "/home";
  };

  // =====================================================
  // CHECK EXISTING LOGIN
  // =====================================================

  useEffect(() => {
    if (isAuthenticated()) {
      const role = getRole();
      navigate(role === "ADMIN" ? "/admin" : role === "DELIVERY_PARTNER" ? "/delivery" : "/home", { replace: true });
    }
  }, [navigate]);

  // =====================================================
  // RESTORE MOBILE
  // =====================================================

  useEffect(() => {
    const previousMobile =
      locationState?.mobile;

    if (previousMobile) {
      const cleanMobile =
        previousMobile
          .replace(/\D/g, "")
          .slice(0, 10);

      setMobile(cleanMobile);
    }
  }, [locationState?.mobile]);

  // =====================================================
  // MSG91 WEB SDK (CUSTOM UI)
  // =====================================================

  useEffect(() => {
    if (!MSG91_WIDGET_ID || !MSG91_TOKEN_AUTH) {
      setMsg91Ready(false);
      return;
    }

    const existing = document.querySelector(
      `script[src="${MSG91_SCRIPT_SRC}"]`
    ) as HTMLScriptElement | null;

    const initialize = () => {
      if (!window.initSendOTP) return;

      window.initSendOTP({
        widgetId: MSG91_WIDGET_ID,
        tokenAuth: MSG91_TOKEN_AUTH,
        exposeMethods: true,
        captchaRenderId: "",
        // MSG91 requires success/failure callbacks in the initialization
        // configuration even when the exposed sendOtp/verifyOtp methods
        // provide their own callbacks. Keep these as no-ops to prevent the
        // widget from throwing "success callback function missing".
        success: () => undefined,
        failure: () => undefined,
      });

      setMsg91Ready(true);
    };

    if (existing) {
      initialize();
      existing.addEventListener("load", initialize);
      return () => existing.removeEventListener("load", initialize);
    }

    const script = document.createElement("script");
    script.src = MSG91_SCRIPT_SRC;
    script.async = true;
    script.onload = initialize;
    script.onerror = () => setMsg91Ready(false);
    document.body.appendChild(script);

    return () => {
      script.onload = null;
    };
  }, []);

  // =====================================================
  // OTP TIMER
  // =====================================================

  useEffect(() => {
    if (seconds <= 0) {
      return;
    }

    const timer =
      window.setInterval(() => {
        setSeconds(
          (previous) => {
            if (previous <= 1) {
              window.clearInterval(
                timer
              );

              return 0;
            }

            return previous - 1;
          }
        );
      }, 1000);

    return () => {
      window.clearInterval(
        timer
      );
    };
  }, [seconds]);

  // =====================================================
  // VALIDATE MOBILE
  // =====================================================

  const isValidMobile =
    (): boolean => {
      return /^[6-9]\d{9}$/.test(
        mobile
      );
    };

  // =====================================================
  // SEND OTP
  // =====================================================

  const handleSendOtp =
    async (): Promise<void> => {
      setError("");
      setMessage("");

      if (!isValidMobile()) {
        setError("Please enter a valid 10-digit mobile number.");
        return;
      }

      if (!MSG91_WIDGET_ID || !MSG91_TOKEN_AUTH) {
        setError("OTP service is not configured. Please contact Vastra support.");
        return;
      }

      if (!msg91Ready || !window.sendOtp) {
        setError("OTP service is still loading. Please try again in a moment.");
        return;
      }

      try {
        setLoading(true);

        const identifier = `91${mobile}`;

        window.sendOtp(
          identifier,
          (data) => {
            const reqId =
              data?.reqId ||
              data?.message ||
              data?.data?.reqId ||
              data?.data?.message ||
              "";

            if (typeof reqId === "string") {
              setMsg91ReqId(reqId);
            }

            setOtpSent(true);
            setOtp("");
            setSeconds(30);
            setMessage("OTP sent successfully to your mobile number.");
            setLoading(false);
          },
          (error) => {
            const message =
              error?.message ||
              error?.description ||
              error?.error ||
              "Unable to send OTP. Please try again.";
            setError(String(message));
            setLoading(false);
          }
        );
      } catch (err: any) {
        setError(
          err?.message ||
          "Unable to send OTP. Please try again."
        );
        setLoading(false);
      }
    };

  // =====================================================
  // VERIFY OTP
  // =====================================================

  const handleVerifyOtp =
    async (): Promise<void> => {
      setError("");
      setMessage("");

      if (!isValidMobile()) {
        setError("Invalid mobile number.");
        return;
      }

      if (!/^\d{6}$/.test(otp)) {
        setError("Please enter the 6-digit OTP.");
        return;
      }

      if (!window.verifyOtp) {
        setError("OTP service is not ready. Please try again.");
        return;
      }

      try {
        setLoading(true);

        window.verifyOtp(
          otp,
          async (msg91Response) => {
            try {
              const accessToken =
                msg91Response?.accessToken ||
                msg91Response?.["access-token"] ||
                msg91Response?.token ||
                msg91Response?.message?.accessToken ||
                msg91Response?.message?.["access-token"] ||
                msg91Response?.data?.accessToken ||
                msg91Response?.data?.["access-token"] ||
                (typeof msg91Response?.message === "string" &&
                msg91Response.message.length > 80
                  ? msg91Response.message
                  : "");

              if (!accessToken) {
                setError("OTP was verified, but the secure login token was not received.");
                setLoading(false);
                return;
              }

              const response = await verifyMsg91Token(
                mobile,
                accessToken
              );

              const data = response.data;
              const token =
                data?.token ||
                data?.accessToken ||
                data?.data?.token ||
                data?.data?.accessToken;
              const user =
                data?.user ||
                data?.data?.user ||
                null;

              if (!token) {
                setError("Login failed. Authentication token was not received.");
                setLoading(false);
                return;
              }

              saveLoginSession(token, user);
              localStorage.setItem("isLoggedIn", "true");

              if (!localStorage.getItem("token")) {
                setError("Login verified, but the authentication session could not be saved.");
                setLoading(false);
                return;
              }

              setMessage("Login successful! Redirecting...");

              const requestedPath = getReturnPath();
              const role = getRole(user);
              const roleHome =
                role === "ADMIN"
                  ? "/admin"
                  : role === "DELIVERY_PARTNER"
                  ? "/delivery"
                  : "/home";
              const privilegedPath =
                requestedPath.startsWith("/admin") ||
                requestedPath.startsWith("/delivery");
              const destination = privilegedPath
                ? roleHome
                : requestedPath;

              window.setTimeout(() => {
                window.location.replace(destination);
              }, 500);
            } catch (err: any) {
              const backendMessage =
                err?.response?.data?.message;
              setError(
                Array.isArray(backendMessage)
                  ? backendMessage.join(", ")
                  : backendMessage ||
                    "Unable to complete secure login. Please try again."
              );
              setLoading(false);
            }
          },
          (error) => {
            const message =
              error?.message ||
              error?.description ||
              error?.error ||
              "Invalid or expired OTP. Please try again.";
            setError(String(message));
            setLoading(false);
          },
          msg91ReqId || undefined
        );
      } catch (err: any) {
        setError(
          err?.message ||
          "Invalid or expired OTP. Please try again."
        );
        setLoading(false);
      }
    };

  // =====================================================
  // CHANGE MOBILE
  // =====================================================

  const handleChangeMobile =
    (): void => {
      setOtpSent(false);

      setOtp("");

      setMsg91ReqId("");

      setMessage("");

      setError("");

      setSeconds(0);
    };

  // =====================================================
  // RESEND OTP
  // =====================================================

  const handleResendOtp =
    async (): Promise<void> => {
      if (seconds > 0 || loading) return;

      setError("");
      setMessage("");

      if (!window.retryOtp) {
        await handleSendOtp();
        return;
      }

      try {
        setLoading(true);
        window.retryOtp(
          null,
          (data) => {
            const reqId =
              data?.reqId ||
              data?.message ||
              data?.data?.reqId ||
              data?.data?.message ||
              msg91ReqId;
            if (typeof reqId === "string") setMsg91ReqId(reqId);
            setSeconds(30);
            setMessage("A new OTP has been sent.");
            setLoading(false);
          },
          (error) => {
            setError(
              String(
                error?.message ||
                error?.description ||
                error?.error ||
                "Unable to resend OTP. Please try again."
              )
            );
            setLoading(false);
          },
          msg91ReqId || undefined
        );
      } catch (err: any) {
        setError(err?.message || "Unable to resend OTP. Please try again.");
        setLoading(false);
      }
    };

  const handleMobileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ): void => {
    const value =
      e.target.value
        .replace(/\D/g, "")
        .slice(0, 10);

    setMobile(value);

    setError("");

    setMessage("");
  };

  // =====================================================
  // HANDLE OTP INPUT
  // =====================================================

  const handleOtpChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ): void => {
    const value =
      e.target.value
        .replace(/\D/g, "")
        .slice(0, 6);

    setOtp(value);

    setError("");

    setMessage("");
  };

  // =====================================================
  // ENTER KEY
  // =====================================================

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>
  ): void => {
    if (
      e.key !== "Enter" ||
      loading
    ) {
      return;
    }

    if (!otpSent) {
      handleSendOtp();
      return;
    }

    if (otp.length === 6) {
      handleVerifyOtp();
    }
  };

  // =====================================================
  // FORMATTED MOBILE
  // =====================================================

  const formattedMobile =
    `+91 ${mobile}`;

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div style={styles.page}>
      <div style={styles.backgroundGlowOne} />
      <div style={styles.backgroundGlowTwo} />

      <div style={styles.card}>

        {/* =================================================
            BRAND
        ================================================= */}

        <div style={styles.brandContainer}>
          <div style={styles.logoMark}>
            V
          </div>

          <div style={styles.logoText}>
            Vastra
          </div>
        </div>

        <div style={styles.brandLine} />

        {/* =================================================
            TITLE
        ================================================= */}

        <h1 style={styles.title}>
          {otpSent
            ? "Verify your number"
            : "Welcome to Vastra"}
        </h1>

        <p style={styles.subtitle}>
          {otpSent
            ? "Enter the verification code sent to your mobile."
            : "Sign in to discover fashion made for you."}
        </p>

        {/* =================================================
            OTP SENT
        ================================================= */}

        {otpSent ? (
          <>
            <div style={styles.mobileCard}>
              <div style={styles.mobileIcon}>
                ✓
              </div>

              <div>
                <p style={styles.mobileLabel}>
                  OTP sent to
                </p>

                <p style={styles.mobileNumber}>
                  {formattedMobile}
                </p>
              </div>

              <button
                type="button"
                onClick={
                  handleChangeMobile
                }
                disabled={loading}
                style={styles.editButton}
              >
                Edit
              </button>
            </div>

            {/* =================================================
                OTP INPUT
            ================================================= */}

            <div style={styles.inputGroup}>
              <label style={styles.label}>
                Verification code
              </label>

              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                disabled={loading}
                placeholder="• • • • • •"
                onChange={
                  handleOtpChange
                }
                onKeyDown={
                  handleKeyDown
                }
                autoFocus
                style={{
                  ...styles.otpInput,
                  borderColor:
                    error
                      ? "#dc5a5a"
                      : "#dce4df",
                }}
              />

              <p style={styles.otpHint}>
                Enter the 6-digit code
              </p>
            </div>

            {/* =================================================
                VERIFY BUTTON
            ================================================= */}

            <button
              type="button"
              onClick={
                handleVerifyOtp
              }
              disabled={
                loading ||
                otp.length !== 6
              }
              style={{
                ...styles.primaryButton,
                opacity:
                  loading ||
                  otp.length !== 6
                    ? 0.6
                    : 1,
                cursor:
                  loading ||
                  otp.length !== 6
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              {loading ? (
                <>
                  <span style={styles.spinner} />
                  Verifying...
                </>
              ) : (
                <>
                  Verify & Continue
                  <span>→</span>
                </>
              )}
            </button>

            {/* =================================================
                RESEND
            ================================================= */}

            <div style={styles.resendContainer}>
              {seconds > 0 ? (
                <p style={styles.timer}>
                  Didn't receive it? Resend in{" "}
                  <strong>
                    {seconds}s
                  </strong>
                </p>
              ) : (
                <button
                  type="button"
                  onClick={
                    handleResendOtp
                  }
                  disabled={loading}
                  style={styles.resendButton}
                >
                  Resend OTP
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            {/* =================================================
                MOBILE INPUT
            ================================================= */}

            <div style={styles.inputGroup}>
              <label style={styles.label}>
                Mobile number
              </label>

              <div
                style={{
                  ...styles.mobileWrapper,
                  borderColor:
                    error
                      ? "#dc5a5a"
                      : "#dce4df",
                }}
              >
                <span style={styles.countryCode}>
                  +91
                </span>

                <div style={styles.verticalLine} />

                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={10}
                  value={mobile}
                  disabled={loading}
                  placeholder="Enter your mobile number"
                  onChange={
                    handleMobileChange
                  }
                  onKeyDown={
                    handleKeyDown
                  }
                  autoFocus
                  style={styles.mobileInput}
                />
              </div>

              <p style={styles.inputHint}>
                We'll send a secure OTP to verify your number.
              </p>
            </div>

            {/* =================================================
                SEND OTP
            ================================================= */}

            <button
              type="button"
              onClick={
                handleSendOtp
              }
              disabled={loading}
              style={{
                ...styles.primaryButton,
                opacity:
                  loading
                    ? 0.65
                    : 1,
                cursor:
                  loading
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              {loading ? (
                <>
                  <span style={styles.spinner} />
                  Sending OTP...
                </>
              ) : (
                <>
                  Continue
                  <span>→</span>
                </>
              )}
            </button>
          </>
        )}

        {/* =================================================
            SUCCESS MESSAGE
        ================================================= */}

        {message && (
          <div style={styles.successMessage}>
            <span style={styles.successIcon}>
              ✓
            </span>

            <span>
              {message}
            </span>
          </div>
        )}

        {/* =================================================
            ERROR MESSAGE
        ================================================= */}

        {error && (
          <div style={styles.errorMessage}>
            <span style={styles.errorIcon}>
              !
            </span>

            <span>
              {error}
            </span>
          </div>
        )}

        {/* =================================================
            TRUST SECTION
        ================================================= */}

        <div style={styles.trustSection}>
          <div style={styles.trustItem}>
            <span style={styles.trustIcon}>
              🔒
            </span>

            <span>
              Secure login
            </span>
          </div>

          <div style={styles.trustDivider} />

          <div style={styles.trustItem}>
            <span style={styles.trustIcon}>
              ✓
            </span>

            <span>
              Privacy protected
            </span>
          </div>
        </div>

        {/* =================================================
            TERMS
        ================================================= */}

        <p style={styles.terms}>
          By continuing, you agree to Vastra's{" "}
          <span style={styles.link}>
            Terms of Service
          </span>{" "}
          and{" "}
          <span style={styles.link}>
            Privacy Policy
          </span>
          .
        </p>

      </div>
    </div>
  );
};

// =====================================================
// STYLES
// =====================================================

const styles: {
  [key: string]: React.CSSProperties;
} = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
    background:
      "linear-gradient(135deg, #f4faf7 0%, #ffffff 48%, #eef8f3 100%)",
    padding: "30px 20px",
    boxSizing: "border-box",
  },

  backgroundGlowOne: {
    position: "absolute",
    width: "450px",
    height: "450px",
    borderRadius: "50%",
    background:
      "rgba(21, 151, 101, 0.08)",
    top: "-220px",
    left: "-180px",
    filter: "blur(20px)",
  },

  backgroundGlowTwo: {
    position: "absolute",
    width: "500px",
    height: "500px",
    borderRadius: "50%",
    background:
      "rgba(42, 180, 126, 0.07)",
    bottom: "-250px",
    right: "-220px",
    filter: "blur(20px)",
  },

  card: {
    position: "relative",
    zIndex: 2,
    width: "100%",
    maxWidth: "500px",
    background: "#ffffff",
    border: "1px solid rgba(216, 228, 222, 0.9)",
    borderRadius: "24px",
    padding: "42px 42px 34px",
    boxSizing: "border-box",
    boxShadow:
      "0 25px 70px rgba(20, 60, 45, 0.12)",
  },

  brandContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "10px",
    marginBottom: "15px",
  },

  logoMark: {
    width: "42px",
    height: "42px",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background:
      "linear-gradient(135deg, #159765, #20b77d)",
    color: "#ffffff",
    fontSize: "23px",
    fontWeight: 900,
    boxShadow:
      "0 8px 20px rgba(21, 151, 101, 0.25)",
  },

  logoText: {
    fontSize: "32px",
    fontWeight: 900,
    letterSpacing: "-1px",
    color: "#18221e",
  },

  brandLine: {
    width: "42px",
    height: "3px",
    borderRadius: "10px",
    background: "#159765",
    margin: "0 auto 28px",
  },

  title: {
    margin: "0",
    textAlign: "center",
    color: "#18221e",
    fontSize: "29px",
    lineHeight: 1.2,
    fontWeight: 800,
    letterSpacing: "-0.5px",
  },

  subtitle: {
    margin:
      "10px auto 30px",
    maxWidth: "380px",
    textAlign: "center",
    color: "#78837e",
    fontSize: "15px",
    lineHeight: 1.6,
  },

  inputGroup: {
    marginBottom: "22px",
  },

  label: {
    display: "block",
    marginBottom: "9px",
    color: "#28342e",
    fontSize: "14px",
    fontWeight: 700,
  },

  mobileWrapper: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    height: "56px",
    boxSizing: "border-box",
    border: "1px solid #dce4df",
    borderRadius: "12px",
    background: "#ffffff",
    overflow: "hidden",
    transition: "border-color 0.2s ease",
  },

  countryCode: {
    paddingLeft: "17px",
    color: "#27332e",
    fontSize: "16px",
    fontWeight: 700,
  },

  verticalLine: {
    width: "1px",
    height: "24px",
    background: "#dce4df",
    margin: "0 13px",
  },

  mobileInput: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    border: "none",
    outline: "none",
    background: "transparent",
    color: "#1d2823",
    fontSize: "16px",
    padding: "0 14px 0 0",
  },

  inputHint: {
    margin: "8px 2px 0",
    color: "#929b96",
    fontSize: "12px",
    lineHeight: 1.5,
  },

  otpInput: {
    width: "100%",
    height: "66px",
    boxSizing: "border-box",
    border: "1px solid #dce4df",
    borderRadius: "12px",
    outline: "none",
    background: "#fbfdfc",
    color: "#18221e",
    fontSize: "27px",
    fontWeight: 800,
    letterSpacing: "9px",
    textAlign: "center",
  },

  otpHint: {
    margin: "8px 0 0",
    textAlign: "center",
    color: "#929b96",
    fontSize: "12px",
  },

  mobileCard: {
    display: "flex",
    alignItems: "center",
    gap: "13px",
    padding: "14px 16px",
    marginBottom: "25px",
    background: "#f5faf7",
    border: "1px solid #dcece3",
    borderRadius: "13px",
  },

  mobileIcon: {
    width: "36px",
    height: "36px",
    flexShrink: 0,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#159765",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: 800,
  },

  mobileLabel: {
    margin: "0 0 3px",
    color: "#89938e",
    fontSize: "11px",
  },

  mobileNumber: {
    margin: 0,
    color: "#25312b",
    fontSize: "15px",
    fontWeight: 800,
  },

  editButton: {
    marginLeft: "auto",
    border: "none",
    background: "transparent",
    color: "#159765",
    fontWeight: 700,
    fontSize: "13px",
    cursor: "pointer",
  },

  primaryButton: {
    width: "100%",
    minHeight: "56px",
    border: "none",
    borderRadius: "12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    background:
      "linear-gradient(135deg, #159765, #19aa70)",
    color: "#ffffff",
    fontSize: "16px",
    fontWeight: 800,
    cursor: "pointer",
    boxShadow:
      "0 10px 24px rgba(21, 151, 101, 0.22)",
  },

  spinner: {
    width: "16px",
    height: "16px",
    borderRadius: "50%",
    border: "2px solid rgba(255,255,255,0.4)",
    borderTopColor: "#ffffff",
    display: "inline-block",
    animation:
      "vastra-spin 0.8s linear infinite",
  },

  resendContainer: {
    textAlign: "center",
    minHeight: "42px",
    marginTop: "17px",
  },

  timer: {
    margin: "10px 0",
    color: "#89938e",
    fontSize: "13px",
  },

  resendButton: {
    border: "none",
    background: "transparent",
    color: "#159765",
    fontSize: "14px",
    fontWeight: 800,
    cursor: "pointer",
    padding: "10px",
  },

  successMessage: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    marginTop: "18px",
    padding: "13px 15px",
    borderRadius: "10px",
    background: "#eef9f3",
    border: "1px solid #d5eee1",
    color: "#147a53",
    fontSize: "13px",
    fontWeight: 600,
  },

  successIcon: {
    width: "20px",
    height: "20px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#159765",
    color: "#ffffff",
    fontSize: "12px",
    fontWeight: 800,
  },

  errorMessage: {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    marginTop: "18px",
    padding: "13px 15px",
    borderRadius: "10px",
    background: "#fff5f5",
    border: "1px solid #f2d6d6",
    color: "#b53b3b",
    fontSize: "13px",
    lineHeight: 1.4,
  },

  errorIcon: {
    width: "20px",
    height: "20px",
    flexShrink: 0,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#d9534f",
    color: "#ffffff",
    fontSize: "12px",
    fontWeight: 800,
  },

  trustSection: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "18px",
    marginTop: "28px",
    paddingTop: "20px",
    borderTop: "1px solid #edf1ef",
  },

  trustItem: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    color: "#89938e",
    fontSize: "11px",
    fontWeight: 600,
  },

  trustIcon: {
    fontSize: "12px",
  },

  trustDivider: {
    width: "1px",
    height: "15px",
    background: "#dce4df",
  },

  terms: {
    margin: "20px auto 0",
    maxWidth: "390px",
    textAlign: "center",
    color: "#9aa29e",
    fontSize: "11px",
    lineHeight: 1.6,
  },

  link: {
    color: "#159765",
    fontWeight: 700,
  },
};

export default Login;