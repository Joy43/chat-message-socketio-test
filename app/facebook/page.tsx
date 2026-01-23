"use client";
import { initializeApp } from "firebase/app";
import {
  FacebookAuthProvider,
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
let app;
let auth;
let facebookProvider;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  facebookProvider = new FacebookAuthProvider();
  facebookProvider.addScope("email");
  facebookProvider.addScope("public_profile");
} catch (error: any) {
  console.error("Firebase initialization error:", error);
}

// ==================== API Configuration ====================
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "ttps://api.naqel.app/api/api;

// ==================== Secure Storage Helper ====================
const secureStorage = {
  data: {} as Record<string, string>,
  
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
  }
};

// ==================== Main Component ====================
const SecureFacebookAuthComponent = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState("DRIVER");
  const [firebaseReady, setFirebaseReady] = useState(false);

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
      setError("Firebase initialization failed. Please check your configuration.");
    }
  }, []);

  /**
   * Handle Facebook Login with Firebase
   */
  const handleFacebookLogin = async () => {
    if (!auth || !facebookProvider) {
      setError("Firebase is not properly initialized. Please refresh the page.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await signInWithPopup(auth, facebookProvider);
      const firebaseUser = result.user;
      
      const idToken = await firebaseUser.getIdToken();
      console.log("Firebase authentication successful");

      // Send ID token to backend
      const response = await fetch(`${API_BASE_URL}/auth/facebook-login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          idToken,
          role: selectedRole,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (data.success) {
        secureStorage.setItem("firebaseUid", data.data.firebaseUid);
        secureStorage.setItem("user", JSON.stringify(data.data.user));
        
        if (data.data.token.accessToken) {
          secureStorage.setItem("accessToken", data.data.token.accessToken);
        }

        setUser(data.data.user);
        console.log("Login successful!");
      }
    } catch (err: any) {
      console.error("Facebook login error:", err);

      const errorMessages: Record<string, string> = {
        "auth/popup-closed-by-user": "Login cancelled. Please try again.",
        "auth/popup-blocked": "Popup blocked. Please allow popups for this site.",
        "auth/account-exists-with-different-credential": "An account already exists with this email using a different sign-in method.",
        "auth/network-request-failed": "Network error. Please check your connection.",
        "auth/too-many-requests": "Too many attempts. Please try again later.",
        "auth/api-key-not-valid": "Firebase API key configuration error. Please check Firebase Console settings.",
        "auth/unauthorized-domain": "This domain is not authorized. Please add it to Firebase Console > Authentication > Settings > Authorized domains.",
      };

      setError(errorMessages[err.code] || err.message || "Failed to login with Facebook.");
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
      console.log("Logout successful");
    } catch (err) {
      console.error("Logout error:", err);
      secureStorage.clear();
      setUser(null);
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
        <h2 style={styles.title}>🔐 Secure Facebook Login</h2>
        
        <div style={styles.securityBadge}>
          <svg style={styles.shieldIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <span>Firebase Auth + Secure Backend</span>
        </div>

        {error && (
          <div style={styles.error}>
            <div style={styles.errorContent}>
              <svg style={styles.errorIcon} viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
              </svg>
              <p style={{margin: 0}}>{error}</p>
            </div>
            <button onClick={() => setError(null)} style={styles.closeBtn} aria-label="Close error">
              ×
            </button>
          </div>
        )}

        {!user ? (
          <div style={styles.loginSection}>
            <div style={styles.roleSelection}>
              <label style={styles.label}>Select your role:</label>
              <div style={styles.radioGroup}>
                <label style={{
                  ...styles.radioLabel,
                  ...(selectedRole === "DRIVER" ? styles.radioLabelActive : {})
                }}>
                  <input
                    type="radio"
                    value="DRIVER"
                    checked={selectedRole === "DRIVER"}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    style={styles.radioInput}
                  />
                  <span>🚗 Driver</span>
                </label>
                <label style={{
                  ...styles.radioLabel,
                  ...(selectedRole === "SHIPPER" ? styles.radioLabelActive : {})
                }}>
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
              onClick={handleFacebookLogin}
              disabled={loading}
              style={{
                ...styles.fbButton,
                ...(loading ? styles.fbButtonDisabled : {}),
              }}
              aria-label="Continue with Facebook"
            >
              {loading ? (
                <>
                  <div style={styles.spinnerSmall}></div>
                  Logging in...
                </>
              ) : (
                <>
                  <svg style={styles.fbIcon} viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M12 2.04C6.5 2.04 2 6.53 2 12.06C2 17.06 5.66 21.21 10.44 21.96V14.96H7.9V12.06H10.44V9.85C10.44 7.34 11.93 5.96 14.22 5.96C15.31 5.96 16.45 6.15 16.45 6.15V8.62H15.19C13.95 8.62 13.56 9.39 13.56 10.18V12.06H16.34L15.89 14.96H13.56V21.96A10 10 0 0 0 22 12.06C22 6.53 17.5 2.04 12 2.04Z"
                    />
                  </svg>
                  Continue with Facebook
                </>
              )}
            </button>

            <p style={styles.privacyNote}>
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        ) : (
          <div style={styles.userSection}>
            <div style={styles.userInfo}>
              {user.photoURL && (
                <img
                  src={user.photoURL}
                  alt={`${user.name || user.displayName}'s profile`}
                  style={styles.profileImage}
                />
              )}
              <h3 style={styles.welcomeText}>Welcome back!</h3>
              <div style={styles.userDetails}>
                <div style={styles.detailRow}>
                  <span style={styles.detailLabel}>Name:</span>
                  <span style={styles.detailValue}>{user.name || user.displayName}</span>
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
                  <span style={user.isVerified ? styles.verifiedBadge : styles.unverifiedBadge}>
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
    backgroundColor: "#f0f2f5",
    padding: "20px",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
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
    textAlign: "center" as const,
    color: "#1c1e21",
  },
  securityBadge: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    backgroundColor: "#e7f3ff",
    color: "#1877f2",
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
    flexDirection: "column" as const,
    alignItems: "center",
    gap: "16px",
    padding: "40px",
    color: "#65676b",
  },
  error: {
    backgroundColor: "#ffebe9",
    border: "1px solid #ff6b6b",
    borderRadius: "8px",
    padding: "14px 16px",
    marginBottom: "20px",
    position: "relative" as const,
  },
  errorContent: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
    color: "#c92a2a",
    paddingRight: "24px",
  },
  errorIcon: {
    width: "20px",
    height: "20px",
    flexShrink: 0,
    marginTop: "2px",
  },
  closeBtn: {
    position: "absolute" as const,
    top: "8px",
    right: "12px",
    background: "none",
    border: "none",
    fontSize: "24px",
    cursor: "pointer",
    color: "#c92a2a",
    lineHeight: "1",
    padding: "4px",
  },
  loginSection: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "24px",
  },
  roleSelection: {
    marginBottom: "4px",
  },
  label: {
    display: "block",
    marginBottom: "12px",
    fontWeight: "600",
    color: "#1c1e21",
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
    border: "2px solid #e4e6eb",
    borderRadius: "8px",
    flex: 1,
    transition: "all 0.2s",
    fontSize: "15px",
    fontWeight: "500",
  },
  radioLabelActive: {
    borderColor: "#1877f2",
    backgroundColor: "#e7f3ff",
  },
  radioInput: {
    cursor: "pointer",
    width: "18px",
    height: "18px",
  },
  fbButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "12px",
    backgroundColor: "#1877f2",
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
  fbButtonDisabled: {
    backgroundColor: "#8ab4f8",
    cursor: "not-allowed",
  },
  fbIcon: {
    width: "24px",
    height: "24px",
  },
  spinner: {
    width: "40px",
    height: "40px",
    border: "4px solid #e4e6eb",
    borderTop: "4px solid #1877f2",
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
    color: "#65676b",
    textAlign: "center" as const,
    margin: "0",
  },
  userSection: {
    textAlign: "center" as const,
  },
  userInfo: {
    marginBottom: "24px",
    padding: "24px",
    backgroundColor: "#f7f8fa",
    borderRadius: "12px",
  },
  profileImage: {
    width: "80px",
    height: "80px",
    borderRadius: "50%",
    marginBottom: "16px",
    border: "3px solid #1877f2",
  },
  welcomeText: {
    fontSize: "20px",
    fontWeight: "600",
    marginBottom: "20px",
    color: "#1c1e21",
  },
  userDetails: {
    display: "flex",
    flexDirection: "column" as const,
    gap: "12px",
    textAlign: "left" as const,
  },
  detailRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "8px 0",
    borderBottom: "1px solid #e4e6eb",
  },
  detailLabel: {
    fontSize: "14px",
    color: "#65676b",
    fontWeight: "500",
  },
  detailValue: {
    fontSize: "14px",
    color: "#1c1e21",
    fontWeight: "500",
  },
  roleBadge: {
    backgroundColor: "#e7f3ff",
    color: "#1877f2",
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
    backgroundColor: "#dc3545",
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
    backgroundColor: "#e08d96",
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
if (typeof document !== 'undefined') {
  document.head.appendChild(styleSheet);
}

export default SecureFacebookAuthComponent;