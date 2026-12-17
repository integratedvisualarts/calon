import Link from 'next/link';
export default async function Login({searchParams}:{searchParams:Promise<{error?:string}>}){
 const q=await searchParams;
 return <section className="pilot-card pilot-login"><small>YOUR BUSINESS. YOUR INTELLIGENCE.</small><h1>Welcome to Calon.</h1><p>Sign in with the account provided by the Calon team.</p>{q.error&&<p role="alert" className="pilot-error">Sign-in failed. Check your credentials or contact Calon.</p>}<form action="/api/pilot/login" method="post"><label>Email<input name="email" type="email" autoComplete="username" required maxLength={254}/></label><label>Password<input name="password" type="password" autoComplete="current-password" required maxLength={256}/></label><button type="submit">Sign in</button></form><p><Link href="/pilot/forgot">Forgot password?</Link></p></section>;
}
