import emailjs from '@emailjs/browser';

const EMAILJS_CONFIG = {
  serviceId: 'service_4mvqabv',
  templateId: 'template_j9g197h',
  publicKey: 'B31Bkg_vlgVd6Z6Ie'
};

export const initializeEmailJS = () => {
  try {
    emailjs.init(EMAILJS_CONFIG.publicKey);
  } catch (error) {
    console.error('Failed to initialize EmailJS:', error);
  }
};

export const sendFeedbackEmail = async (
  rating: number,
  userName: string,
  userEmail: string,
  message: string
) => {
  const templateParams = {
    rating,
    user_name: userName,
    user_email: userEmail,
    message: message || 'No additional message provided'
  };

  return emailjs.send(
    EMAILJS_CONFIG.serviceId,
    EMAILJS_CONFIG.templateId,
    templateParams,
    EMAILJS_CONFIG.publicKey
  );
};

export default {
  initialize: initializeEmailJS,
  sendFeedback: sendFeedbackEmail
};
