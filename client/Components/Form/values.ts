export interface FormValues {
    register: { username: string; email: string; password: string; password1: string; enableGravatar: boolean };
    login: { username: string; password: string };
    forgotpassword: { username: string };
    resetpassword: { password: string; password1: string };
    profile: { email: string; newPassword: string; newPasswordAgain: string };
    userAdmin: { username: string };
    newsAdmin: { newsText: string };
    banlistAdmin: { ip: string };
}
export type FormName = keyof FormValues;
