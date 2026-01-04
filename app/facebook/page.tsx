/**
 * Firebase Facebook Authentication - React Example
 * This demonstrates how to integrate Facebook login with Firebase
 * and connect it to your NestJS backend
 */
"use client";
import { initializeApp } from "firebase/app";
import {
  FacebookAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { useState } from "react";

// ==================== Firebase Configuration ====================
const firebaseConfig = {
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const facebookProvider = new FacebookAuthProvider();

// Request additional permissions
facebookProvider.addScope("email");
facebookProvider.addScope("public_profile");

// ==================== API Configuration ====================
const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:3000";

// ==================== Main Component ====================
const FacebookAuthComponent = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedRole, setSelectedRole] = useState("DRIVER"); // or 'SHIPPER'

  /**
   * Handle Facebook Login with Firebase
   */
  const handleFacebookLogin = async () => {
    setLoading(true);
    setError(null);

    try {
      // Step 1: Sign in with Facebook via Firebase
      console.log("Initiating Facebook login...");
      const result = await signInWithPopup(auth, facebookProvider);

      // Step 2: Get Facebook credential and access token
      const credential = FacebookAuthProvider.credentialFromResult(result);
      const accessToken = credential.accessToken;
      const firebaseUser = result.user;

      console.log("Firebase user:", firebaseUser);
      console.log("Facebook access token obtained");

      // Step 3: Send access token to your backend
      const response = await fetch(`${API_BASE_URL}/auth/facebook-login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include", // Important for cookies
        body: JSON.stringify({
          accessToken: accessToken,
          role: selectedRole,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      if (data.success) {
        // Step 4: Store tokens
        localStorage.setItem("accessToken", data.data.token.accessToken);
        localStorage.setItem("refreshToken", data.data.token.refreshToken);
        localStorage.setItem("firebaseUid", data.data.firebaseUid);
        localStorage.setItem("user", JSON.stringify(data.data.user));

        // Update component state
        setUser(data.data.user);

        console.log("Login successful!");
        console.log("User:", data.data.user);

        // Redirect to dashboard or home
        // window.location.href = '/dashboard';
      }
    } catch (error) {
      console.error("Facebook login error:", error);

      // Handle specific Firebase errors
      if (error.code === "auth/popup-closed-by-user") {
        setError("Login cancelled. Please try again.");
      } else if (
        error.code === "auth/account-exists-with-different-credential"
      ) {
        setError(
          "An account already exists with the same email but different sign-in credentials."
        );
      } else if (error.code === "auth/popup-blocked") {
        setError(
          "Popup was blocked by the browser. Please allow popups for this site."
        );
      } else {
        setError(error.message || "Failed to login with Facebook");
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle Logout
   */
  const handleLogout = async () => {
    try {
      // Sign out from Firebase
      await signOut(auth);

      // Call backend logout endpoint
      const accessToken = localStorage.getItem("accessToken");
      if (accessToken) {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          credentials: "include",
          body: JSON.stringify({
            refreshToken: localStorage.getItem("refreshToken"),
          }),
        });
      }

      // Clear local storage
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("firebaseUid");
      localStorage.removeItem("user");

      setUser(null);
      console.log("Logged out successfully");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  /**
   * Make authenticated API request
   */
  const makeAuthenticatedRequest = async (endpoint, options = {}) => {
    const accessToken = localStorage.getItem("accessToken");

    if (!accessToken) {
      throw new Error("No access token found. Please login first.");
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        ...options.headers,
      },
      credentials: "include",
    });

    // Handle token refresh if needed
    if (response.status === 401) {
      // Token expired, try to refresh
      const refreshToken = localStorage.getItem("refreshToken");
      const refreshResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ refreshToken }),
      });

      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json();
        localStorage.setItem("accessToken", refreshData.data.accessToken);

        // Retry original request with new token
        return makeAuthenticatedRequest(endpoint, options);
      } else {
        // Refresh failed, logout user
        handleLogout();
        throw new Error("Session expired. Please login again.");
      }
    }

    return response.json();
  };

  // ==================== UI ====================
  return (
    <div className="auth-container" style={styles.container}>
      <div className="auth-card" style={styles.card}>
        <h2 style={styles.title}>Facebook Authentication with Firebase</h2>

        {error && (
          <div style={styles.error}>
            <p>{error}</p>
            <button onClick={() => setError(null)} style={styles.closeBtn}>
              ×
            </button>
          </div>
        )}

        {!user ? (
          <div style={styles.loginSection}>
            {/* Role Selection */}
            <div style={styles.roleSelection}>
              <label style={styles.label}>Select your role:</label>
              <div style={styles.radioGroup}>
                <label style={styles.radioLabel}>
                  <input
                    type="radio"
                    value="DRIVER"
                    checked={selectedRole === "DRIVER"}
                    onChange={(e) => setSelectedRole(e.target.value)}
                  />
                  Driver
                </label>
                <label style={styles.radioLabel}>
                  <input
                    type="radio"
                    value="SHIPPER"
                    checked={selectedRole === "SHIPPER"}
                    onChange={(e) => setSelectedRole(e.target.value)}
                  />
                  Shipper
                </label>
              </div>
            </div>

            {/* Facebook Login Button */}
            <button
              onClick={handleFacebookLogin}
              disabled={loading}
              style={{
                ...styles.fbButton,
                ...(loading ? styles.fbButtonDisabled : {}),
              }}
            >
              {loading ? (
                <span>Logging in...</span>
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
          </div>
        ) : (
          <div style={styles.userSection}>
            <div style={styles.userInfo}>
              <h3>Welcome, {user.name}!</h3>
              <p>
                <strong>Email:</strong> {user.email}
              </p>
              <p>
                <strong>Role:</strong> {user.role}
              </p>
              <p>
                <strong>Verified:</strong> {user.isVerified ? "Yes" : "No"}
              </p>
            </div>
            <button onClick={handleLogout} style={styles.logoutButton}>
              Logout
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
    backgroundColor: "#f5f5f5",
    padding: "20px",
  },
  card: {
    backgroundColor: "white",
    borderRadius: "12px",
    boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
    padding: "40px",
    maxWidth: "400px",
    width: "100%",
  },
  title: {
    fontSize: "24px",
    fontWeight: "600",
    marginBottom: "24px",
    textAlign: "center",
    color: "#333",
  },
  error: {
    backgroundColor: "#fee",
    border: "1px solid #fcc",
    borderRadius: "8px",
    padding: "12px",
    marginBottom: "20px",
    color: "#c33",
    position: "relative",
  },
  closeBtn: {
    position: "absolute",
    top: "8px",
    right: "12px",
    background: "none",
    border: "none",
    fontSize: "20px",
    cursor: "pointer",
    color: "#c33",
  },
  loginSection: {
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },
  roleSelection: {
    marginBottom: "10px",
  },
  label: {
    display: "block",
    marginBottom: "10px",
    fontWeight: "500",
    color: "#555",
  },
  radioGroup: {
    display: "flex",
    gap: "20px",
  },
  radioLabel: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    cursor: "pointer",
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
    padding: "12px 24px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "background-color 0.2s",
    width: "100%",
  },
  fbButtonDisabled: {
    backgroundColor: "#ccc",
    cursor: "not-allowed",
  },
  fbIcon: {
    width: "24px",
    height: "24px",
  },
  userSection: {
    textAlign: "center",
  },
  userInfo: {
    marginBottom: "24px",
    textAlign: "left",
    padding: "20px",
    backgroundColor: "#f9f9f9",
    borderRadius: "8px",
  },
  logoutButton: {
    backgroundColor: "#dc3545",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "12px 24px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "background-color 0.2s",
    width: "100%",
  },
};

export default FacebookAuthComponent;
