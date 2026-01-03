"use client";
import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

// TypeScript interfaces
interface GoogleLoginResponse {
  success: boolean;
  data: {
    user: {
      id: string;
      email: string;
      name: string;
      role: string;
      isVerified: boolean;
    };
    token: {
      accessToken: string;
      refreshToken: string;
    };
  };
  message: string;
}

type UserRole = "DRIVER" | "SHIPPER";

const GoogleLoginComponent: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const API_BASE_URL = "http://localhost:3000"; // Your backend URL

  // Handle Google OAuth response
  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (!selectedRole) {
      setError("Please select a role first (Driver or Shipper)");
      return;
    }

    const idToken = credentialResponse?.credential;
    if (!idToken) {
      console.error("No Google ID Token found");
      setError("Google login failed. No ID token found.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Send to backend
      const result = await axios.post<GoogleLoginResponse>(
        `${API_BASE_URL}/auth/google-login`,
        {
          id_token: idToken,
          role: selectedRole,
        }
      );

      if (result.data.success) {
        // Save tokens
        localStorage.setItem("accessToken", result.data.data.token.accessToken);
        localStorage.setItem(
          "refreshToken",
          result.data.data.token.refreshToken
        );
        localStorage.setItem("user", JSON.stringify(result.data.data.user));

        // Redirect based on role
        if (result.data.data.user.role === "DRIVER") {
          router.push("/driver/dashboard");
        } else {
          router.push("/shipper/dashboard");
        }
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Google login failed. Please try again."
      );
      console.error("Google login error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError("Google login failed. Please try again.");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Sign in with Google
          </h2>
          <p className="text-gray-600">Please select your role:</p>
        </div>

        <div className="space-y-4 mb-6">
          <button
            className={`w-full flex items-center p-4 border-2 rounded-xl transition-all duration-200 ${
              selectedRole === "DRIVER"
                ? "border-blue-500 bg-blue-50 shadow-md"
                : "border-gray-200 hover:border-blue-300 hover:bg-gray-50"
            } ${loading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
            onClick={() => {
              setSelectedRole("DRIVER");
              setError(null);
            }}
            disabled={loading}
          >
            <div className="text-4xl mr-4">🚚</div>
            <div className="text-left flex-1">
              <h3 className="text-lg font-semibold text-gray-900">Driver</h3>
              <p className="text-sm text-gray-600">
                Transport goods and earn money
              </p>
            </div>
            {selectedRole === "DRIVER" && (
              <div className="text-blue-500 text-xl font-bold">✓</div>
            )}
          </button>

          <button
            className={`w-full flex items-center p-4 border-2 rounded-xl transition-all duration-200 ${
              selectedRole === "SHIPPER"
                ? "border-green-500 bg-green-50 shadow-md"
                : "border-gray-200 hover:border-green-300 hover:bg-gray-50"
            } ${loading ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
            onClick={() => {
              setSelectedRole("SHIPPER");
              setError(null);
            }}
            disabled={loading}
          >
            <div className="text-4xl mr-4">📦</div>
            <div className="text-left flex-1">
              <h3 className="text-lg font-semibold text-gray-900">Shipper</h3>
              <p className="text-sm text-gray-600">
                Send your packages with ease
              </p>
            </div>
            {selectedRole === "SHIPPER" && (
              <div className="text-green-500 text-xl font-bold">✓</div>
            )}
          </button>
        </div>

        {selectedRole && (
          <div className="mb-6 flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              type="standard"
              theme="outline"
              text="continue_with"
              size="large"
            />
          </div>
        )}

        {!selectedRole && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-center">
            <p className="text-sm text-amber-800">
              👆 Please select a role to continue
            </p>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center py-4 text-blue-600">
            <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Signing in with Google...</span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800 text-sm flex items-center">
              <span className="mr-2">⚠️</span>
              {error}
            </p>
          </div>
        )}

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-gray-500">OR</span>
          </div>
        </div>

        <div className="text-center">
          <a
            href="/login"
            className="text-blue-600 hover:text-blue-700 font-medium hover:underline"
          >
            Sign in with Email
          </a>
        </div>
      </div>
    </div>
  );
};

export default GoogleLoginComponent;
