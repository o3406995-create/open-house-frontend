export const CONTACT_US_CONSTANTS = {
  // Where the page is, and how the link to it reads in the bar
  ROUTE: "/contact-us",
  NAV_LABEL: "Contact Us",

  // Page copy
  TITLE: "Contact Us",
  INTRO: "Have a question or a suggestion? Send us a message and we will reply by email.",

  // The form
  NAME_LABEL: "Your name",
  EMAIL_LABEL: "Your email",
  EMAIL_HELP: "We reply to this address.",
  MESSAGE_LABEL: "Message",
  COUNT: (used: number, max: number) => `${used} / ${max}`,

  // Button states
  SUBMIT: "Send message",
  SENDING: "Sending...",

  // After the message was sent
  SUCCESS_TITLE: "Thank you",
  SUCCESS_TEXT: "Your message was sent. We will reply by email.",
  SEND_ANOTHER: "Send another message",

  // Validation messages
  NAME_REQUIRED: "Please enter your name.",
  NAME_TOO_LONG: "Your name must be at most 100 characters.",
  EMAIL_REQUIRED: "Please enter your email.",
  EMAIL_INVALID: "Please enter a valid email address.",
  MESSAGE_REQUIRED: "Please write a message.",
  MESSAGE_TOO_LONG: "Your message must be at most 2000 characters.",

  // What is said when the message could not be sent
  ERROR_TOO_MANY: "Too many messages were sent lately. Please try again later.",
  ERROR_UNAVAILABLE: "Messages cannot be sent right now. Please try again later.",
  ERROR_NETWORK: "We could not reach the server. Check your connection and try again.",
  ERROR_GENERIC: "Your message could not be sent. Please try again.",

  // Rules (the same as on the server)
  NAME_MAX_LENGTH: 100,
  MESSAGE_MAX_LENGTH: 2000,
}
