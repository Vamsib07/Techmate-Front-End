// Stubbed Base44 client to avoid external SDK/socket usage.
// Returns safe fallbacks so legacy code won't throw if still referenced.

const noData = () => [];
const noop = () => {};
const resolved = (value) => Promise.resolve(value);
const rejected = (message = 'Not implemented') => Promise.reject(new Error(message));

const makeEntityApi = () => ({
  filter: async () => noData(),
  list: async () => noData(),
  create: async () => ({}),
  update: async () => ({}),
  delete: async () => ({}),
});

export const base44 = {
  auth: {
    me: async () => ({}),
    isAuthenticated: async () => false,
    logout: noop,
    redirectToLogin: noop,
  },
  entities: new Proxy(
    {},
    {
      get: () => makeEntityApi(),
    }
  ),
  integrations: {
    Core: {
      CreateFileSignedUrl: async () => ({}),
      UploadPrivateFile: async () => ({}),
      ExtractDataFromUploadedFile: async () => ({}),
      InvokeLLM: async () => ({}),
      SendEmail: async () => ({}),
      SendSMS: async () => ({}),
      GenerateImage: async () => ({}),
    },
  },
  functions: {
    invoke: async () => ({}),
  },
  appLogs: {
    logUserInApp: async () => {},
  },
};
