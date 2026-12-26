export {};
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      VITE_SERVER_HOST_PORT: string;
      VITE_TOKEN_NAME: string;
    }
  }

  interface InitializeComponent {
    init: () => void;
  }
}
