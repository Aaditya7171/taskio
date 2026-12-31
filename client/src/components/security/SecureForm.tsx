import React, { useEffect, useState } from 'react';
import { generateCSRFToken, storeCSRFToken, getCSRFToken } from '@/utils/security';

interface SecureFormProps {
  children: React.ReactNode;
  onSubmit: (e: React.FormEvent) => void;
  className?: string;
}

const SecureForm: React.FC<SecureFormProps> = ({
  children,
  onSubmit,
  className
}) => {
  const [csrfToken, setCsrfToken] = useState<string>('');

  useEffect(() => {
    const token = generateCSRFToken();
    storeCSRFToken(token);
    setCsrfToken(token);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const storedToken = getCSRFToken();
    if (!storedToken || storedToken !== csrfToken) {
      console.error('CSRF token validation failed');
      return;
    }

    const lastSubmitTime = sessionStorage.getItem('last-form-submit');
    const currentTime = Date.now();

    if (lastSubmitTime && currentTime - parseInt(lastSubmitTime, 10) < 1000) {
      console.error('Form submission rate limit exceeded');
      return;
    }

    sessionStorage.setItem('last-form-submit', currentTime.toString());
    onSubmit(e);
  };

  return (
    <form onSubmit={handleSubmit} className={className}>
      <input type="hidden" name="csrf-token" value={csrfToken} />
      {children}
    </form>
  );
};

export default SecureForm;
