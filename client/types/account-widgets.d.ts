declare module 'react-google-recaptcha' {
    const recaptcha: import('react').ComponentType<{ sitekey: string; theme: 'dark' | 'light'; onChange: (value: string | null) => void }>;
    export default recaptcha;
}
