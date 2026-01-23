"use client";
import { initializeApp } from "firebase/app";
import {
  OAuthProvider,
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { useState, useEffect } from "react";

// ==================== Firebase Configuration ====================
const firebaseConfig = {
  apiKey: "AIzaSyCVzZ8BbTEAmPFc0M3BsUrWlqzuzl6kh_w",
  authDomain: "adel-d2a96.firebaseapp.com",
  projectId: "adel-d2a96",
  storageBucket: "adel-d2a96.firebasestorage.app",
  messagingSenderId: "61854665332",
  appId: "1:61854665332:web:42d0e1586ab99720addf21",
  measurementId: "G-6SVLKR00SC",
};

// Initialize Firebase
let app: any;
let auth: any;
let appleProvider: any;
let googleProvider: any;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);

  // Apple Provider
  appleProvider = new OAuthProvider("apple.com");
  appleProvider.addScope("email");
  appleProvider.addScope("name");

  // Google Provider
  googleProvider = new GoogleAuthProvider();
  googleProvider.addScope("email");
  googleProvider.addScope("profile");
} catch (error: any) {
  console.error("Firebase initialization error:", error);
}

// ==================== API Configuration ====================
const API_BASE_URL = "https://api.naqel.app";

// ==================== Secure Storage Helper ====================
const secureStorage: {
  data: Record<string, string>;
  setItem: (key: string, value: string) => void;
  getItem: (key: string) => string | null;
  removeItem: (key: string) => void;
  clear: () => void;
} = {
  data: {},

  setItem(key: string, value: string) {
    this.data[key] = value;
    try {
      sessionStorage.setItem(key, value);
    } catch (e) {
      console.warn("Storage unavailable:", e);
    }
  },

  getItem(key: string): string | null {
    try {
      return sessionStorage.getItem(key) || this.data[key] || null;
    } catch (e) {
      return this.data[key] || null;
    }
  },

  removeItem(key: string) {
    delete this.data[key];
    try {
      sessionStorage.removeItem(key);
    } catch (e) {
      console.warn("Storage unavailable:", e);
    }
  },

  clear() {
    this.data = {};
    try {
      sessionStorage.clear();
    } catch (e) {
      console.warn("Storage unavailable:", e);
    }
  },
};

// ==================== Main Component ====================
const SecureAppleAuthComponent = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("DRIVER");
  const [firebaseReady, setFirebaseReady] = useState<boolean>(false);
  const [authProvider, setAuthProvider] = useState<"apple" | "google" | null>(
    null,
  );

  // Check Firebase initialization and existing session
  useEffect(() => {
    if (auth) {
      setFirebaseReady(true);
      const storedUser = secureStorage.getItem("user");
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch (e) {
          console.error("Failed to parse stored user:", e);
          secureStorage.clear();
        }
      }
    } else {
      setError(
        "Firebase initialization failed. Please check your configuration.",
      );
    }
  }, []);

  /**
   * Handle Google Login with Firebase
   */
  const handleGoogleLogin = async () => {
    if (!auth || !googleProvider) {
      setError(
        "Firebase is not properly initialized. Please refresh the page.",
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const firebaseUser = result.user;

      const idToken = await firebaseUser.getIdToken();
      console.log("Firebase Google authentication successful");

      // Send ID token to backend
      const response = await fetch(
        `${API_BASE_URL}/auth/firebase-google-login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            idToken,
            role: selectedRole,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (data.success) {
        secureStorage.setItem("user", JSON.stringify(data.data.user));

        if (data.data.token.accessToken) {
          secureStorage.setItem("accessToken", data.data.token.accessToken);
        }

        setUser(data.data.user);
        setAuthProvider("google");
        console.log("Google login successful!");
      }
    } catch (err: any) {
      console.error("Google login error:", err);

      const errorMessages: Record<string, string> = {
        "auth/popup-closed-by-user": "Login cancelled. Please try again.",
        "auth/popup-blocked":
          "Popup blocked. Please allow popups for this site.",
        "auth/account-exists-with-different-credential":
          "An account already exists with this email using a different sign-in method.",
        "auth/network-request-failed":
          "Network error. Please check your connection.",
        "auth/too-many-requests": "Too many attempts. Please try again later.",
        "auth/api-key-not-valid":
          "Firebase API key configuration error. Please check Firebase Console settings.",
        "auth/unauthorized-domain":
          "This domain is not authorized. Please add it to Firebase Console > Authentication > Settings > Authorized domains.",
      };

      setError(
        errorMessages[err.code] ||
          err.message ||
          "Failed to login with Google.",
      );
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle Apple Login with Firebase
   */
  const handleAppleLogin = async () => {
    if (!auth || !appleProvider) {
      setError(
        "Firebase is not properly initialized. Please refresh the page.",
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await signInWithPopup(auth, appleProvider);
      const firebaseUser = result.user;

      const idToken = await firebaseUser.getIdToken();
      console.log("Firebase authentication successful");

      // Send ID token to backend
      const response = await fetch(`${API_BASE_URL}/auth/apple-login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          id_token: idToken,
          role: selectedRole,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (data.success) {
        secureStorage.setItem("user", JSON.stringify(data.data.user));

        if (data.data.token.accessToken) {
          secureStorage.setItem("accessToken", data.data.token.accessToken);
        }

        setUser(data.data.user);
        setAuthProvider("apple");
        console.log("Login successful!");
      }
    } catch (err: any) {
      console.error("Apple login error:", err);

      const errorMessages: Record<string, string> = {
        "auth/popup-closed-by-user": "Login cancelled. Please try again.",
        "auth/popup-blocked":
          "Popup blocked. Please allow popups for this site.",
        "auth/account-exists-with-different-credential":
          "An account already exists with this email using a different sign-in method.",
        "auth/network-request-failed":
          "Network error. Please check your connection.",
        "auth/too-many-requests": "Too many attempts. Please try again later.",
        "auth/api-key-not-valid":
          "Firebase API key configuration error. Please check Firebase Console settings.",
        "auth/unauthorized-domain":
          "This domain is not authorized. Please add it to Firebase Console > Authentication > Settings > Authorized domains.",
      };

      setError(
        errorMessages[err.code] || err.message || "Failed to login with Apple.",
      );
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle Logout
   */
  const handleLogout = async () => {
    setLoading(true);

    try {
      if (auth) {
        await signOut(auth);
      }

      const accessToken = secureStorage.getItem("accessToken");
      if (accessToken) {
        try {
          await fetch(`${API_BASE_URL}/auth/logout`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            credentials: "include",
          });
        } catch (e) {
          console.error("Logout API call failed:", e);
        }
      }

      secureStorage.clear();
      setUser(null);
      setAuthProvider(null);
      console.log("Logout successful");
    } catch (err: any) {
      console.error("Logout error:", err);
      secureStorage.clear();
      setUser(null);
      setAuthProvider(null);
    } finally {
      setLoading(false);
    }
  };

  // ==================== UI ====================
  if (!firebaseReady) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.loadingContainer}>
            <div style={styles.spinner}></div>
            <p>Initializing Firebase...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h2 style={styles.title}>🔐 Secure Authentication</h2>

        <div style={styles.securityBadge}>
          <svg
            style={styles.shieldIcon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
            />
          </svg>
          <span>Firebase Auth + Secure Backend</span>
        </div>

        {error && (
          <div style={styles.error}>
            <div style={styles.errorContent}>
              <svg
                style={styles.errorIcon}
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
              <p style={{ margin: 0 }}>{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              style={styles.closeBtn}
              aria-label="Close error"
            >
              ×
            </button>
          </div>
        )}

        {!user ? (
          <div style={styles.loginSection}>
            <div style={styles.roleSelection}>
              <label style={styles.label}>Select your role:</label>
              <div style={styles.radioGroup}>
                <label
                  style={{
                    ...styles.radioLabel,
                    ...(selectedRole === "DRIVER"
                      ? styles.radioLabelActive
                      : {}),
                  }}
                >
                  <input
                    type="radio"
                    value="DRIVER"
                    checked={selectedRole === "DRIVER"}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    style={styles.radioInput}
                  />
                  <span>🚗 Driver</span>
                </label>
                <label
                  style={{
                    ...styles.radioLabel,
                    ...(selectedRole === "SHIPPER"
                      ? styles.radioLabelActive
                      : {}),
                  }}
                >
                  <input
                    type="radio"
                    value="SHIPPER"
                    checked={selectedRole === "SHIPPER"}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    style={styles.radioInput}
                  />
                  <span>📦 Shipper</span>
                </label>
              </div>
            </div>

            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              style={{
                ...styles.googleButton,
                ...(loading ? styles.googleButtonDisabled : {}),
              }}
              aria-label="Continue with Google"
            >
              {loading ? (
                <>
                  <div style={styles.spinnerSmall}></div>
                  Logging in...
                </>
              ) : (
                <>
                  <svg style={styles.googleIcon} viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </>
              )}
            </button>

            <button
              onClick={handleAppleLogin}
              disabled={loading}
              style={{
                ...styles.appleButton,
                ...(loading ? styles.appleButtonDisabled : {}),
              }}
              aria-label="Continue with Apple"
            >
              {loading ? (
                <>
                  <div style={styles.spinnerSmall}></div>
                  Logging in...
                </>
              ) : (
                <>
                  <svg
                    style={styles.appleIcon}
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                  </svg>
                  Continue with Apple
                </>
              )}
            </button>

            <p style={styles.privacyNote}>
              By continuing, you agree to our Terms of Service and Privacy
              Policy
            </p>
          </div>
        ) : (
          <div style={styles.userSection}>
            <div style={styles.userInfo}>
              {user.profilePicture && (
                <img
                  src={user.profilePicture}
                  alt={`${user.name}'s profile`}
                  style={styles.profileImage}
                />
              )}
              <h3 style={styles.welcomeText}>Welcome back!</h3>
              <div style={styles.userDetails}>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Name:</span>
                  <span style={styles.detailValue}>{user.name}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Email:</span>
                  <span style={styles.detailValue}>{user.email}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Role:</span>
                  <span style={styles.roleBadge}>{user.role}</span>
                </div>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Status:</span>
                  <span
                    style={
                      user.isVerified
                        ? styles.verifiedBadge
                        : styles.unverifiedBadge
                    }
                  >
                    {user.isVerified ? "✓ Verified" : "⚠ Unverified"}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              disabled={loading}
              style={{
                ...styles.logoutButton,
                ...(loading ? styles.logoutButtonDisabled : {}),
              }}
              aria-label="Logout"
            >
              {loading ? "Logging out..." : "Logout"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== Styles ====================
const styles = {
  container: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "100vh",
    backgroundColor: "#f5f5f7",
    padding: "20px",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
  card: {
    backgroundColor: "white",
    borderRadius: "16px",
    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1), 0 4px 16px rgba(0, 0, 0, 0.08)",
    padding: "48px 40px",
    maxWidth: "440px",
    width: "100%",
  },
  title: {
    fontSize: "28px",
    fontWeight: "700",
    marginBottom: "12px",
    textAlign: "center",
    color: "#1d1d1f",
  },
  securityBadge: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    backgroundColor: "#f0f0f5",
    color: "#000000",
    padding: "8px 16px",
    borderRadius: "20px",
    fontSize: "13px",
    fontWeight: "500",
    marginBottom: "24px",
  },
  shieldIcon: {
    width: "16px",
    height: "16px",
  },
  loadingContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "16px",
    padding: "40px",
    color: "#86868b",
  },
  error: {
    backgroundColor: "#fff5f5",
    border: "1px solid #fc3d39",
    borderRadius: "8px",
    padding: "14px 16px",
    marginBottom: "20px",
    position: "relative",
  },
  errorContent: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    color: "#d1180b",
    paddingRight: "24px",
  },
  errorIcon: {
    width: "20px",
    height: "20px",
    flexShrink: 0,
    marginTop: "2px",
  },
  closeBtn: {
    position: "absolute",
    top: "8px",
    right: "12px",
    background: "none",
    border: "none",
    fontSize: "24px",
    cursor: "pointer",
    color: "#d1180b",
    lineHeight: "1",
    padding: "4px",
  },
  loginSection: {
    display: "flex",
    flexDirection: "column",
    gap: "24px",
  },
  roleSelection: {
    marginBottom: "4px",
  },
  label: {
    display: "block",
    marginBottom: "12px",
    fontWeight: "600",
    color: "#1d1d1f",
    fontSize: "15px",
  },
  radioGroup: {
    display: "flex",
    gap: "16px",
  },
  radioLabel: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    cursor: "pointer",
    padding: "12px 20px",
    border: "2px solid #d2d2d7",
    borderRadius: "8px",
    flex: 1,
    transition: "all 0.2s",
    fontSize: "15px",
    fontWeight: "500",
  },
  radioLabelActive: {
    borderColor: "#000000",
    backgroundColor: "#f5f5f7",
  },
  radioInput: {
    cursor: "pointer",
    width: "18px",
    height: "18px",
  },
  googleButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    backgroundColor: "#ffffff",
    color: "#3c4043",
    border: "1px solid #dadce0",
    borderRadius: "8px",
    padding: "14px 24px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "all 0.2s",
    width: "100%",
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.05)",
  },
  googleButtonDisabled: {
    backgroundColor: "#f8f9fa",
    cursor: "not-allowed",
    opacity: 0.6,
  },
  googleIcon: {
    width: "20px",
    height: "20px",
  },
  appleButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    backgroundColor: "#000000",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "14px 24px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "background-color 0.2s",
    width: "100%",
  },
  appleButtonDisabled: {
    backgroundColor: "#86868b",
    cursor: "not-allowed",
  },
  appleIcon: {
    width: "24px",
    height: "24px",
  },
  spinner: {
    width: "40px",
    height: "40px",
    border: "4px solid #d2d2d7",
    borderTop: "4px solid #000000",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  spinnerSmall: {
    width: "16px",
    height: "16px",
    border: "2px solid rgba(255, 255, 255, 0.3)",
    borderTop: "2px solid white",
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  privacyNote: {
    fontSize: "12px",
    color: "#86868b",
    textAlign: "center",
    margin: "0",
  },
  userSection: {
    textAlign: "center",
  },
  userInfo: {
    marginBottom: "24px",
    padding: "24px",
    backgroundColor: "#f5f5f7",
    borderRadius: "12px",
  },
  profileImage: {
    width: "80px",
    height: "80px",
    borderRadius: "50%",
    marginBottom: "16px",
    border: "3px solid #000000",
  },
  welcomeText: {
    fontSize: "20px",
    fontWeight: "600",
    marginBottom: "20px",
    color: "#1d1d1f",
  },
  userDetails: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    textAlign: "left",
  },
  detailRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "8px 0",
    borderBottom: "1px solid #d2d2d7",
  },
  detailLabel: {
    fontSize: "14px",
    color: "#86868b",
    fontWeight: "500",
  },
  detailValue: {
    fontSize: "14px",
    color: "#1d1d1f",
    fontWeight: "500",
  },
  roleBadge: {
    backgroundColor: "#f0f0f5",
    color: "#000000",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "13px",
    fontWeight: "600",
  },
  verifiedBadge: {
    backgroundColor: "#d4edda",
    color: "#155724",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "13px",
    fontWeight: "600",
  },
  unverifiedBadge: {
    backgroundColor: "#fff3cd",
    color: "#856404",
    padding: "4px 12px",
    borderRadius: "12px",
    fontSize: "13px",
    fontWeight: "600",
  },
  logoutButton: {
    backgroundColor: "#fc3d39",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "14px 24px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    width: "100%",
    transition: "background-color 0.2s",
  },
  logoutButtonDisabled: {
    backgroundColor: "#fc9d9a",
    cursor: "not-allowed",
  },
};

// Add CSS animation for spinner
const styleSheet = document.createElement("style");
styleSheet.textContent = `
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;
if (typeof document !== "undefined") {
  document.head.appendChild(styleSheet);
}

export default SecureAppleAuthComponent;
