declare module 'react-bootstrap-slider' {
    const slider: import('react').ComponentType<{ value: number; slideStop: (event: { target: { value: string | number } }) => void; step: number; min: number; max: number }>;
    export default slider;
}
declare module 'react-google-recaptcha' {
    const recaptcha: import('react').ComponentType<{ sitekey: string; theme: 'dark' | 'light'; onChange: (value: string | null) => void }>;
    export default recaptcha;
}
