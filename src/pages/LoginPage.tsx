import React, { useState, useEffect } from 'react';
import { getApiBaseURL } from '../Utils/helper';
import statesConfig from '../config/stateCode.json'; // Import the JSON config

interface State {
  stateCode: string;
  stateName: string;
}

interface Country {
  countryCode: string;
  countryName: string;
  states: State[];
}

interface StatesConfig {
  countries: Country[];
}

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [agreement, setAgreement] = useState(false);
  const [isExistingUser, setIsExistingUser] = useState(false);
  const [checkingUser, setCheckingUser] = useState(false);
  const [userChecked, setUserChecked] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [stateError, setStateError] = useState('');
  const [emailCheckTimeout, setEmailCheckTimeout] = useState<number | null>(null);

  // Get US states from config
  const usStates = (statesConfig as StatesConfig).countries
    .find(country => country.countryCode === 'US')?.states || [];

  // Email validation - validates email format and domain
  const validateEmail = (email: string) => {
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    
    if (!email || email.trim() === '') {
      return 'Email is required';
    }
    
    const trimmedEmail = email.trim();
    
    if (!emailRegex.test(trimmedEmail)) {
      return 'Please enter a valid email address';
    }
    
    const emailParts = trimmedEmail.split('@');
    if (emailParts.length !== 2) {
      return 'Please enter a valid email address';
    }
    
    const domain = emailParts[1]?.toLowerCase();
    
    if (!domain || domain.length === 0) {
      return 'Please enter a valid email domain';
    }
    
    const domainParts = domain.split('.');
    if (domainParts.length < 2) {
      return 'Please enter a valid email domain';
    }
    
    const tld = domainParts[domainParts.length - 1];
    if (!tld || tld.length < 2) {
      return 'Please enter a valid email domain';
    }
    
    return '';
  };

  // Phone validation - US format
  const validatePhone = (phone: string) => {
    if (!phone) {
      return 'Phone number is required';
    }
    
    const digitsOnly = phone.replace(/\D/g, '');
    
    if (digitsOnly.length < 10) {
      return 'Please enter a valid 10-digit phone number';
    }
    
    if (digitsOnly.length > 11) {
      return 'Phone number is too long';
    }
    
    return '';
  };

  // State validation
  const validateState = (state: string) => {
    if (!state || state.trim() === '') {
      return 'State is required';
    }
    return '';
  };

  // Handle email change with validation
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newEmail = e.target.value;
    setEmail(newEmail);
    setEmailError('');
    setUserChecked(false);
    setIsExistingUser(false);
    
    // Clear existing timeout
    if (emailCheckTimeout) {
      clearTimeout(emailCheckTimeout);
    }
    
    if (newEmail.trim()) {
      const error = validateEmail(newEmail);
      setEmailError(error);
      
      // Auto-check user after 1 second of inactivity (debounce)
      if (!error) {
        const timeout = setTimeout(() => {
          checkUserExists(newEmail);
        }, 1000);
        setEmailCheckTimeout(timeout);
      }
    }
  };

  // Separate function to check if user exists
  const checkUserExists = async (emailToCheck: string) => {
    const emailValidationError = validateEmail(emailToCheck);
    
    if (emailToCheck && !emailValidationError) {
      setCheckingUser(true);
      setError('');
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      
      try {
        const response = await fetch(`${getApiBaseURL()}/auth/check-user`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Time-Zone': tz,
          },
          body: JSON.stringify({ email: emailToCheck })
        });

        const data = await response.json();
        setIsExistingUser(data.exists || false);
        setUserChecked(true);
      } catch (err) {
        console.error('Error checking user:', err);
        setIsExistingUser(false);
        setUserChecked(true);
      } finally {
        setCheckingUser(false);
      }
    }
  };

  // Check user on email blur (for desktop Tab key behavior)
  const handleEmailBlur = async () => {
    // Clear any pending timeout
    if (emailCheckTimeout) {
      clearTimeout(emailCheckTimeout);
      setEmailCheckTimeout(null);
    }
    
    const emailValidationError = validateEmail(email);
    
    // Only check if not already checked and email is valid
    if (email && !emailValidationError && !userChecked && !checkingUser) {
      await checkUserExists(email);
    }
  };

  // Handle phone change with validation
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPhone = e.target.value;
    setPhone(newPhone);
    setPhoneError('');
    
    if (newPhone.trim()) {
      const error = validatePhone(newPhone);
      setPhoneError(error);
    }
  };

  // Handle state change with validation
  const handleStateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newState = e.target.value;
    setStateCode(newState);
    setStateError('');
    
    if (newState.trim()) {
      const error = validateState(newState);
      setStateError(error);
    }
  };

  // Check if form is valid
  const isFormValid = () => {
    if (!email.trim()) return false;
    
    const emailValid = validateEmail(email) === '';
    
    if (isExistingUser) {
      return emailValid;
    }
    
    if (!phone.trim() || !stateCode.trim() || !agreement) return false;
    
    const phoneValid = validatePhone(phone) === '';
    const stateValid = validateState(stateCode) === '';
    
    return emailValid && phoneValid && stateValid && agreement;
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (emailCheckTimeout) {
        clearTimeout(emailCheckTimeout);
      }
    };
  }, [emailCheckTimeout]);

  const handleSubmit = async () => {
    setError('');

    // Final validation
    const emailValidationError = validateEmail(email);
    if (emailValidationError) {
      setError(emailValidationError);
      return;
    }

    if (!isExistingUser) {
      const phoneValidationError = validatePhone(phone);
      if (phoneValidationError) {
        setError(phoneValidationError);
        return;
      }

      const stateValidationError = validateState(stateCode);
      if (stateValidationError) {
        setError(stateValidationError);
        return;
      }

      if (!agreement) {
        setError('Please accept the user agreement to continue');
        return;
      }
    }

    try {
      if (isExistingUser) {
        // Existing user - direct login
        window.location.href = `${getApiBaseURL()}/auth/login?email=${encodeURIComponent(email)}`;
      } else {
        // New user - signup with email, phone, and state
        window.location.href = `${getApiBaseURL()}/auth/login?email=${encodeURIComponent(email)}&phone=${encodeURIComponent(phone)}&state=${encodeURIComponent(stateCode)}`;
      }
    } catch (err) {
      console.error('Error:', err);
      setError('An error occurred. Please try again.');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 px-4">
      <div className="bg-white p-6 sm:p-8 rounded-lg shadow-md w-full max-w-sm sm:max-w-md">
        <div className="text-center mb-6">
          <h1 className="text-xl sm:text-2xl font-bold mb-2">Welcome to</h1>
          <h2 className="text-lg sm:text-xl font-semibold mb-2" style={{ color: '#CC00CC' }}>
            Fantasy Sport Exchange
          </h2>
          <p className="text-gray-500 text-sm sm:text-base">
            {userChecked ? (isExistingUser ? 'Welcome back!' : 'Create your account') : 'Sign in or create account'}
          </p>
        </div>

        <div className="space-y-4">
          {/* Email Input */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={handleEmailChange}
              onBlur={handleEmailBlur}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent ${
                emailError ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="user@example.com"
            />
            {checkingUser && (
              <p className="text-xs text-blue-600 mt-1">Checking user...</p>
            )}
            {emailError && (
              <p className="text-xs text-red-600 mt-1">{emailError}</p>
            )}
            {userChecked && isExistingUser && !emailError && (
              <p className="text-xs text-green-600 mt-1">✓ Existing user found</p>
            )}
            {userChecked && !isExistingUser && !emailError && (
              <p className="text-xs text-blue-600 mt-1">New user - please complete registration</p>
            )}
          </div>

          {/* Phone Input - Only for new users */}
          {userChecked && !isExistingUser && !emailError && (
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number *
              </label>
              <input
                type="tel"
                id="phone"
                value={phone}
                onChange={handlePhoneChange}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent ${
                  phoneError ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="(555) 123-4567"
              />
              {phoneError && (
                <p className="text-xs text-red-600 mt-1">{phoneError}</p>
              )}
              {phone && !phoneError && (
                <p className="text-xs text-green-600 mt-1">✓ Valid phone number</p>
              )}
            </div>
          )}

          {/* State Dropdown - Only for new users */}
          {userChecked && !isExistingUser && !emailError && (
            <div>
              <label htmlFor="state" className="block text-sm font-medium text-gray-700 mb-1">
                State *
              </label>
              <select
                id="state"
                value={stateCode}
                onChange={handleStateChange}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent ${
                  stateError ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">Select your state</option>
                {usStates.map((state) => (
                  <option key={state.stateCode} value={state.stateCode}>
                    {state.stateName}
                  </option>
                ))}
              </select>
              {stateError && (
                <p className="text-xs text-red-600 mt-1">{stateError}</p>
              )}
              {stateCode && !stateError && (
                <p className="text-xs text-green-600 mt-1">✓ State selected</p>
              )}
            </div>
          )}

          {/* User Agreement - Only for new users */}
          {userChecked && !isExistingUser && !emailError && (
            <div className="flex items-start">
              <input
                type="checkbox"
                id="agreement"
                checked={agreement}
                onChange={(e) => setAgreement(e.target.checked)}
                className="mt-1 h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded cursor-pointer"
              />
              <label htmlFor="agreement" className="ml-2 text-sm text-gray-700 cursor-pointer">
                I agree to the{' '}
                <a href="/terms" className="text-purple-600 hover:text-purple-700 underline">
                  Terms of Service
                </a>{' '}
                and{' '}
                <a href="/privacy" className="text-purple-600 hover:text-purple-700 underline">
                  Privacy Policy
                </a>
              </label>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={!isFormValid() || !userChecked}
            className={`w-full px-4 py-3 rounded-lg font-semibold transition-colors ${
              !isFormValid() || !userChecked
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-purple-600 hover:bg-purple-700 text-white'
            }`}
          >
            {isExistingUser ? 'Sign In with Yahoo!' : 'Sign Up with Yahoo!'}
          </button>
        </div>

        <p className="text-xs text-gray-500 text-center mt-4">
          By continuing, you'll be redirected to Yahoo! for authentication
        </p>
      </div>
    </div>
  );
};

export default LoginPage;