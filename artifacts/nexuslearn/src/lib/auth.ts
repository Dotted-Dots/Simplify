export function getToken(): string | null {
  return localStorage.getItem("nexuslearn_token");
}

export function setToken(token: string): void {
  localStorage.setItem("nexuslearn_token", token);
}

export function clearToken(): void {
  localStorage.removeItem("nexuslearn_token");
}

export function isLoggedIn(): boolean {
  return !!getToken();
}
