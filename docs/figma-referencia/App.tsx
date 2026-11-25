import { useState, useEffect, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
type Screen =
  | "onboarding"
  | "auth_select"
  | "login"
  | "register_select"
  | "register_company"
  | "register_employee"
  | "location_permission"
  | "home"
  | "checkin_confirm"
  | "checkin_success"
  | "checkout_confirm"
  | "checkout_success"
  | "history"
  | "notifications"
  | "map"
  | "company_employees";

type UserType = "empresa" | "colaborador" | null;

// ─── Data ─────────────────────────────────────────────────────────────────────
const RECORDS = [
  { date: "Seg, 01 Set", entry: "08:02", exit: "17:45", hours: "9h 43m", status: "ok" },
  { date: "Ter, 02 Set", entry: "07:58", exit: "18:01", hours: "10h 03m", status: "ok" },
  { date: "Qua, 03 Set", entry: "09:15", exit: "17:30", hours: "8h 15m", status: "late" },
  { date: "Qui, 04 Set", entry: "08:00", exit: "17:00", hours: "9h 00m", status: "ok" },
  { date: "Sex, 05 Set", entry: "08:10", exit: "17:55", hours: "9h 45m", status: "ok" },
];

const NOTIFICATIONS = [
  { id: 1, type: "alert", title: "Ponto não registrado", body: "Você esqueceu de registrar a saída ontem.", time: "há 2h", read: false },
  { id: 2, type: "info", title: "Novo colaborador", body: "Ana Lima entrou na equipe Desenvolvimento.", time: "há 5h", read: false },
  { id: 3, type: "success", title: "Ponto aprovado", body: "Seu ajuste de ponto de 03/09 foi aprovado.", time: "ontem", read: true },
  { id: 4, type: "alert", title: "Fora do raio", body: "Pedro Souza tentou registrar fora da área.", time: "ontem", read: true },
  { id: 5, type: "info", title: "Relatório mensal", body: "O relatório de Agosto está disponível.", time: "há 3 dias", read: true },
];

const EMPLOYEES = [
  { id: 1, name: "Ana Lima", role: "Desenvolvedora", status: "active", avatar: "AL" },
  { id: 2, name: "Pedro Souza", role: "Designer", status: "active", avatar: "PS" },
  { id: 3, name: "Carla Mendes", role: "QA Engineer", status: "inactive", avatar: "CM" },
  { id: 4, name: "Rafael Torres", role: "Backend Dev", status: "active", avatar: "RT" },
];

// ─── Hooks ────────────────────────────────────────────────────────────────────
function useCurrentTime() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return time;
}

function formatTime(date: Date) {
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatDate(date: Date) {
  return date.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
}

function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ─── Shared UI ────────────────────────────────────────────────────────────────
function BackButton({ onClick, label = "Voltar" }: { onClick: () => void; label?: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: "none", border: "none", cursor: "pointer", padding: 0,
        display: "flex", alignItems: "center", gap: 6,
        color: "var(--color-muted-foreground)", fontFamily: "var(--font-sans)",
        fontSize: 14, marginBottom: 28,
      }}
    >
      ← {label}
    </button>
  );
}

function Input({ label, placeholder, type = "text", value, onChange }: {
  label: string; placeholder?: string; type?: string;
  value: string; onChange: (v: string) => void;
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: "block", fontFamily: "var(--font-sans)", fontSize: 13, fontWeight: 600, color: "var(--color-foreground)", marginBottom: 6 }}>
        {label}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          width: "100%", padding: "13px 16px",
          border: "1.5px solid var(--color-border)",
          borderRadius: 12, fontFamily: "var(--font-sans)", fontSize: 15,
          color: "var(--color-foreground)", backgroundColor: "var(--color-card)",
          outline: "none", transition: "border-color 0.15s",
          boxSizing: "border-box",
        }}
        onFocus={e => (e.target.style.borderColor = "var(--color-primary)")}
        onBlur={e => (e.target.style.borderColor = "var(--color-border)")}
      />
    </div>
  );
}

function PrimaryButton({ label, onClick, color = "var(--color-primary)", icon }: {
  label: string; onClick: () => void; color?: string; icon?: string;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%", padding: "17px",
        backgroundColor: color, color: "#fff",
        border: "none", borderRadius: 18,
        fontFamily: "var(--font-sans)", fontSize: 16, fontWeight: 700,
        cursor: "pointer", display: "flex", alignItems: "center",
        justifyContent: "center", gap: 8, transition: "opacity 0.15s",
        letterSpacing: "-0.2px",
      }}
      onMouseEnter={e => (e.currentTarget.style.opacity = "0.88")}
      onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
    >
      {icon && <span style={{ fontSize: 18 }}>{icon}</span>}
      {label}
    </button>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState<Screen>("auth_select");
  const [userType, setUserType] = useState<UserType>(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<string | null>(null);
  const [unread] = useState(2);
  const now = useCurrentTime();

  const go = (s: Screen) => setScreen(s);

  const handleCheckIn = () => {
    setCheckInTime(now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    setCheckedIn(true);
    go("checkin_success");
  };

  const handleCheckOut = () => {
    setCheckOutTime(now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    setCheckedIn(false);
    go("checkout_success");
  };

  const showNav = ["home", "history", "notifications", "map", "company_employees"].includes(screen);

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100%", backgroundColor: "var(--color-background)", padding: "20px 16px" }}>
      <div style={{
        width: 390, minHeight: 780,
        backgroundColor: "var(--color-background)",
        borderRadius: 40,
        boxShadow: "0 32px 80px rgba(15,25,35,0.14), 0 4px 16px rgba(15,25,35,0.06)",
        overflow: "hidden", position: "relative",
        display: "flex", flexDirection: "column",
        border: "1px solid var(--color-border)",
      }}>
        {/* Status bar */}
        <StatusBar />

        {/* Screen content */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {screen === "auth_select" && <AuthSelectScreen userType={userType} onSelect={t => { setUserType(t); go("login"); }} onRegister={t => { setUserType(t); go("register_select"); }} />}
          {screen === "login" && <LoginScreen userType={userType} onBack={() => go("auth_select")} onLogin={() => go("location_permission")} onRegister={() => go("register_select")} />}
          {screen === "register_select" && <RegisterSelectScreen userType={userType} onBack={() => go("auth_select")} onCompany={() => go("register_company")} onEmployee={() => go("register_employee")} />}
          {screen === "register_company" && <RegisterCompanyScreen onBack={() => go("register_select")} onDone={() => go("location_permission")} />}
          {screen === "register_employee" && <RegisterEmployeeScreen onBack={() => go("register_select")} onDone={() => go("location_permission")} />}
          {screen === "location_permission" && <LocationPermissionScreen onAllow={() => go("home")} onDeny={() => go("home")} />}
          {screen === "home" && <HomeScreen now={now} checkedIn={checkedIn} checkInTime={checkInTime} userType={userType} onCheckIn={() => go("checkin_confirm")} onCheckOut={() => go("checkout_confirm")} onEmployees={() => go("company_employees")} />}
          {screen === "checkin_confirm" && <ConfirmScreen type="checkin" time={formatTime(now)} onConfirm={handleCheckIn} onCancel={() => go("home")} />}
          {screen === "checkin_success" && <SuccessScreen type="checkin" time={checkInTime!} onDone={() => go("home")} />}
          {screen === "checkout_confirm" && <ConfirmScreen type="checkout" time={formatTime(now)} onConfirm={handleCheckOut} onCancel={() => go("home")} />}
          {screen === "checkout_success" && <SuccessScreen type="checkout" time={checkOutTime!} checkInTime={checkInTime} onDone={() => go("home")} />}
          {screen === "history" && <HistoryScreen onBack={() => go("home")} />}
          {screen === "notifications" && <NotificationsScreen onBack={() => go("home")} />}
          {screen === "map" && <MapScreen onBack={() => go("home")} />}
          {screen === "company_employees" && <CompanyEmployeesScreen onBack={() => go("home")} onAdd={() => go("register_employee")} />}
        </div>

        {/* Bottom nav */}
        {showNav && (
          <BottomNav
            active={screen as any}
            userType={userType}
            unread={unread}
            onHome={() => go("home")}
            onHistory={() => go("history")}
            onNotifications={() => go("notifications")}
            onMap={() => go("map")}
            onEmployees={() => go("company_employees")}
          />
        )}

        {/* Home indicator */}
        <div style={{ height: 28, display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: showNav ? "var(--color-card)" : "var(--color-background)" }}>
          <div style={{ width: 120, height: 4, backgroundColor: "var(--color-foreground)", opacity: 0.15, borderRadius: 2 }} />
        </div>
      </div>
    </div>
  );
}

// ─── Status Bar ───────────────────────────────────────────────────────────────
function StatusBar() {
  return (
    <div style={{ height: 50, backgroundColor: "var(--color-background)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px", flexShrink: 0 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: 14 }}>9:41</span>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <svg width="15" height="11" viewBox="0 0 15 11" fill="none">
          <rect x="0" y="3" width="2.5" height="8" rx="1" fill="currentColor" opacity="0.3" />
          <rect x="4" y="2" width="2.5" height="9" rx="1" fill="currentColor" opacity="0.5" />
          <rect x="8" y="0" width="2.5" height="11" rx="1" fill="currentColor" opacity="0.8" />
          <rect x="12" y="0" width="2.5" height="11" rx="1" fill="currentColor" />
        </svg>
        <svg width="15" height="12" viewBox="0 0 15 12" fill="none">
          <path d="M7.5 2.5C9.8 2.5 11.8 3.5 13.2 5.1L14.5 3.8C12.7 1.8 10.2.5 7.5.5 4.8.5 2.3 1.8.5 3.8L1.8 5.1C3.2 3.5 5.2 2.5 7.5 2.5Z" fill="currentColor" opacity="0.3" />
          <path d="M7.5 5.5C9 5.5 10.3 6.1 11.3 7.1L12.6 5.8C11.2 4.4 9.4 3.5 7.5 3.5 5.6 3.5 3.8 4.4 2.4 5.8L3.7 7.1C4.7 6.1 6 5.5 7.5 5.5Z" fill="currentColor" opacity="0.6" />
          <circle cx="7.5" cy="10" r="1.5" fill="currentColor" />
        </svg>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ width: 22, height: 11, border: "1.5px solid currentColor", borderRadius: 3, padding: 1.5, display: "flex" }}>
            <div style={{ flex: 1, backgroundColor: "currentColor", borderRadius: 1 }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Auth Select ──────────────────────────────────────────────────────────────
function AuthSelectScreen({ userType, onSelect, onRegister }: {
  userType: UserType;
  onSelect: (t: UserType) => void;
  onRegister: (t: UserType) => void;
}) {
  const [selected, setSelected] = useState<UserType>(userType);

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px 24px", display: "flex", flexDirection: "column" }}>
      {/* Logo */}
      <div style={{ marginBottom: 36, marginTop: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: "linear-gradient(135deg, #1A6EFF, #00C896)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <circle cx="11" cy="11" r="9" stroke="white" strokeWidth="1.8" />
              <path d="M11 6V11L14 14" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 22, fontWeight: 800, color: "var(--color-foreground)", letterSpacing: "-0.5px" }}>PontoFlex</span>
        </div>
        <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)", margin: 0 }}>
          Controle de jornada simplificado
        </p>
      </div>

      <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 22, fontWeight: 700, margin: "0 0 6px", color: "var(--color-foreground)" }}>
        Quem é você?
      </h2>
      <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)", margin: "0 0 24px" }}>
        Selecione seu perfil para continuar
      </p>

      {/* Type cards */}
      {(["empresa", "colaborador"] as UserType[]).map(type => {
        const isEmpresa = type === "empresa";
        const isSelected = selected === type;
        return (
          <button
            key={type!}
            onClick={() => setSelected(type)}
            style={{
              width: "100%", padding: "20px", marginBottom: 12,
              backgroundColor: isSelected ? "rgba(26,110,255,0.06)" : "var(--color-card)",
              border: `2px solid ${isSelected ? "var(--color-primary)" : "var(--color-border)"}`,
              borderRadius: 20, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 16,
              textAlign: "left", transition: "all 0.15s",
            }}
          >
            <div style={{
              width: 52, height: 52, borderRadius: 16, flexShrink: 0,
              backgroundColor: isSelected ? "var(--color-primary)" : "var(--color-muted)",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "background-color 0.15s",
            }}>
              {isEmpresa ? (
                <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                  <rect x="3" y="8" width="20" height="16" rx="2" stroke={isSelected ? "#fff" : "var(--color-muted-foreground)"} strokeWidth="1.8" />
                  <path d="M8 8V6C8 4.9 8.9 4 10 4H16C17.1 4 18 4.9 18 6V8" stroke={isSelected ? "#fff" : "var(--color-muted-foreground)"} strokeWidth="1.8" />
                  <path d="M3 14H23" stroke={isSelected ? "#fff" : "var(--color-muted-foreground)"} strokeWidth="1.8" />
                  <rect x="10" y="13" width="6" height="5" rx="1" fill={isSelected ? "#fff" : "var(--color-muted-foreground)"} opacity="0.5" />
                </svg>
              ) : (
                <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                  <circle cx="13" cy="9" r="5" stroke={isSelected ? "#fff" : "var(--color-muted-foreground)"} strokeWidth="1.8" />
                  <path d="M4 22C4 17.6 8.1 14 13 14C17.9 14 22 17.6 22 22" stroke={isSelected ? "#fff" : "var(--color-muted-foreground)"} strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
            </div>
            <div>
              <p style={{ fontFamily: "var(--font-sans)", fontSize: 16, fontWeight: 700, margin: "0 0 3px", color: "var(--color-foreground)", textTransform: "capitalize" }}>
                {type}
              </p>
              <p style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-muted-foreground)", margin: 0 }}>
                {isEmpresa ? "Cadastre sua empresa e gerencie colaboradores" : "Registre sua entrada e saída com facilidade"}
              </p>
            </div>
            {isSelected && (
              <div style={{ marginLeft: "auto", width: 22, height: 22, borderRadius: "50%", backgroundColor: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
                  <path d="M1 5L4.5 8.5L11 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </button>
        );
      })}

      <div style={{ flex: 1 }} />

      <PrimaryButton label="Entrar" onClick={() => selected && onSelect(selected)} />
      <div style={{ height: 12 }} />
      <button
        onClick={() => selected && onRegister(selected)}
        style={{
          width: "100%", padding: "17px",
          backgroundColor: "transparent", color: "var(--color-primary)",
          border: "1.5px solid var(--color-primary)", borderRadius: 18,
          fontFamily: "var(--font-sans)", fontSize: 16, fontWeight: 600,
          cursor: "pointer",
        }}
      >
        Criar conta
      </button>
    </div>
  );
}

// ─── Login ────────────────────────────────────────────────────────────────────
function LoginScreen({ userType, onBack, onLogin, onRegister }: {
  userType: UserType; onBack: () => void; onLogin: () => void; onRegister: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px 24px", display: "flex", flexDirection: "column" }}>
      <BackButton onClick={onBack} />

      <div style={{ marginBottom: 32 }}>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          padding: "6px 12px", borderRadius: 20,
          backgroundColor: "rgba(26,110,255,0.08)",
          marginBottom: 12,
        }}>
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, fontWeight: 600, color: "var(--color-primary)", textTransform: "capitalize" }}>
            {userType === "empresa" ? "🏢 Empresa" : "👤 Colaborador"}
          </span>
        </div>
        <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 26, fontWeight: 700, margin: "0 0 6px" }}>Bem-vindo de volta</h2>
        <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)", margin: 0 }}>
          Entre com sua conta para continuar
        </p>
      </div>

      <Input label="E-mail" placeholder="seu@email.com" type="email" value={email} onChange={setEmail} />
      <Input label="Senha" placeholder="••••••••" type="password" value={password} onChange={setPassword} />

      <div style={{ textAlign: "right", marginBottom: 28, marginTop: -4 }}>
        <button style={{ background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-primary)", fontWeight: 600 }}>
          Esqueci minha senha
        </button>
      </div>

      <PrimaryButton label="Entrar" onClick={onLogin} />

      <p style={{ textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)", marginTop: 20 }}>
        Não tem conta?{" "}
        <button onClick={onRegister} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-primary)", fontWeight: 700, fontFamily: "var(--font-sans)", fontSize: 14 }}>
          Criar agora
        </button>
      </p>

      {/* Divider */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "20px 0" }}>
        <div style={{ flex: 1, height: 1, backgroundColor: "var(--color-border)" }} />
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--color-muted-foreground)" }}>ou continue com</span>
        <div style={{ flex: 1, height: 1, backgroundColor: "var(--color-border)" }} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {["Google", "Apple"].map(p => (
          <button key={p} style={{
            padding: "13px", border: "1.5px solid var(--color-border)",
            borderRadius: 14, backgroundColor: "var(--color-card)",
            fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: 600,
            color: "var(--color-foreground)", cursor: "pointer",
          }}>
            {p === "Google" ? "G " : "  "}{p}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Register Select ──────────────────────────────────────────────────────────
function RegisterSelectScreen({ userType, onBack, onCompany, onEmployee }: {
  userType: UserType; onBack: () => void; onCompany: () => void; onEmployee: () => void;
}) {
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px 24px", display: "flex", flexDirection: "column" }}>
      <BackButton onClick={onBack} />
      <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 26, fontWeight: 700, margin: "0 0 6px" }}>Criar conta</h2>
      <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)", margin: "0 0 32px" }}>
        O que você gostaria de cadastrar?
      </p>

      {[
        { label: "Cadastrar Empresa", desc: "Registre sua empresa e comece a gerenciar a equipe", icon: "🏢", onClick: onCompany, color: "#1A6EFF" },
        { label: "Sou Colaborador", desc: "Acesse o sistema com o convite da sua empresa", icon: "👤", onClick: onEmployee, color: "#00C896" },
      ].map(({ label, desc, icon, onClick, color }) => (
        <button
          key={label}
          onClick={onClick}
          style={{
            width: "100%", padding: "22px 20px", marginBottom: 14,
            backgroundColor: "var(--color-card)", border: "1.5px solid var(--color-border)",
            borderRadius: 20, cursor: "pointer", textAlign: "left",
            display: "flex", alignItems: "center", gap: 16, transition: "border-color 0.15s",
          }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = color)}
          onMouseLeave={e => (e.currentTarget.style.borderColor = "var(--color-border)")}
        >
          <div style={{ width: 50, height: 50, borderRadius: 14, backgroundColor: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>
            {icon}
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontFamily: "var(--font-sans)", fontSize: 15, fontWeight: 700, margin: "0 0 4px", color: "var(--color-foreground)" }}>{label}</p>
            <p style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-muted-foreground)", margin: 0 }}>{desc}</p>
          </div>
          <span style={{ color: "var(--color-muted-foreground)", fontSize: 18 }}>›</span>
        </button>
      ))}
    </div>
  );
}

// ─── Register Company ─────────────────────────────────────────────────────────
function RegisterCompanyScreen({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [name, setName] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [segment, setSegment] = useState("");
  const [address, setAddress] = useState("");
  const [radius, setRadius] = useState("100");
  const [adminName, setAdminName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px 32px" }}>
      <BackButton onClick={onBack} />

      <div style={{ marginBottom: 28 }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, background: "linear-gradient(135deg,#1A6EFF,#0054D4)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
          <span style={{ fontSize: 24 }}>🏢</span>
        </div>
        <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 24, fontWeight: 700, margin: "0 0 6px" }}>Cadastrar Empresa</h2>
        <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)", margin: 0 }}>
          Preencha os dados para criar sua conta empresarial
        </p>
      </div>

      {/* Section */}
      <SectionLabel label="Dados da Empresa" />
      <Input label="Nome da empresa" placeholder="Acme Tecnologia Ltda" value={name} onChange={setName} />
      <Input label="CNPJ" placeholder="00.000.000/0001-00" value={cnpj} onChange={setCnpj} />
      <Input label="Segmento" placeholder="Tecnologia, Saúde, Varejo..." value={segment} onChange={setSegment} />
      <Input label="Endereço da empresa" placeholder="Av. Paulista, 1000 — São Paulo, SP" value={address} onChange={setAddress} />

      <div style={{ marginBottom: 16 }}>
        <label style={{ display: "block", fontFamily: "var(--font-sans)", fontSize: 13, fontWeight: 600, color: "var(--color-foreground)", marginBottom: 6 }}>
          Raio de alcance: <span style={{ color: "var(--color-primary)" }}>{radius}m</span>
        </label>
        <input
          type="range" min="50" max="500" step="25"
          value={radius}
          onChange={e => setRadius(e.target.value)}
          style={{ width: "100%", accentColor: "var(--color-primary)", height: 4 }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 11, color: "var(--color-muted-foreground)" }}>50m</span>
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 11, color: "var(--color-muted-foreground)" }}>500m</span>
        </div>
      </div>

      <SectionLabel label="Administrador" />
      <Input label="Seu nome completo" placeholder="João da Silva" value={adminName} onChange={setAdminName} />
      <Input label="E-mail" placeholder="joao@acme.com" type="email" value={email} onChange={setEmail} />
      <Input label="Senha" placeholder="Mínimo 8 caracteres" type="password" value={password} onChange={setPassword} />

      <div style={{ marginTop: 8 }}>
        <PrimaryButton label="Cadastrar Empresa" onClick={onDone} icon="🏢" />
      </div>
    </div>
  );
}

function SectionLabel({ label }: { label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, marginTop: 4 }}>
      <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, fontWeight: 700, color: "var(--color-muted-foreground)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</span>
      <div style={{ flex: 1, height: 1, backgroundColor: "var(--color-border)" }} />
    </div>
  );
}

// ─── Register Employee ────────────────────────────────────────────────────────
function RegisterEmployeeScreen({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [role, setRole] = useState("");
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px 32px" }}>
      <BackButton onClick={onBack} />

      <div style={{ marginBottom: 28 }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, background: "linear-gradient(135deg,#00C896,#009966)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
          <span style={{ fontSize: 24 }}>👤</span>
        </div>
        <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 24, fontWeight: 700, margin: "0 0 6px" }}>Cadastrar Colaborador</h2>
        <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)", margin: 0 }}>
          Complete seu perfil para começar a registrar o ponto
        </p>
      </div>

      <SectionLabel label="Dados Pessoais" />
      <Input label="Nome completo" placeholder="Ana Lima" value={name} onChange={setName} />
      <Input label="CPF" placeholder="000.000.000-00" value={cpf} onChange={setCpf} />
      <Input label="Cargo / Função" placeholder="Desenvolvedora, Designer..." value={role} onChange={setRole} />

      <SectionLabel label="Acesso à Empresa" />
      <div style={{ marginBottom: 16, padding: "14px 16px", backgroundColor: "rgba(26,110,255,0.05)", border: "1px solid rgba(26,110,255,0.15)", borderRadius: 12 }}>
        <p style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-primary)", margin: "0 0 8px", fontWeight: 600 }}>
          💡 Código de convite
        </p>
        <p style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-muted-foreground)", margin: 0 }}>
          Solicite o código de 6 dígitos ao seu gestor para vincular à empresa.
        </p>
      </div>
      <Input label="Código de convite" placeholder="Ex: ABC123" value={code} onChange={setCode} />

      <SectionLabel label="Conta" />
      <Input label="E-mail" placeholder="ana@empresa.com" type="email" value={email} onChange={setEmail} />
      <Input label="Senha" placeholder="Mínimo 8 caracteres" type="password" value={password} onChange={setPassword} />

      <div style={{ marginTop: 8 }}>
        <PrimaryButton label="Criar Minha Conta" onClick={onDone} color="var(--color-accent)" icon="✓" />
      </div>
    </div>
  );
}

// ─── Location Permission ──────────────────────────────────────────────────────
function LocationPermissionScreen({ onAllow, onDeny }: { onAllow: () => void; onDeny: () => void }) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "32px 28px 32px", textAlign: "center" }}>
      {/* Illustration */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "relative", marginBottom: 40 }}>
          {/* Outer pulse rings */}
          <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: 200, height: 200, borderRadius: "50%", backgroundColor: "rgba(26,110,255,0.06)", border: "1px solid rgba(26,110,255,0.1)" }} />
          <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: 150, height: 150, borderRadius: "50%", backgroundColor: "rgba(26,110,255,0.08)", border: "1px solid rgba(26,110,255,0.15)" }} />
          {/* Center */}
          <div style={{ position: "relative", zIndex: 1, width: 100, height: 100, borderRadius: "50%", background: "linear-gradient(135deg,#1A6EFF,#0054D4)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 16px 48px rgba(26,110,255,0.35)" }}>
            <svg width="42" height="42" viewBox="0 0 42 42" fill="none">
              <path d="M21 4C14.4 4 9 9.4 9 16C9 24 21 38 21 38C21 38 33 24 33 16C33 9.4 27.6 4 21 4Z" fill="white" opacity="0.9" />
              <circle cx="21" cy="16" r="5" fill="#1A6EFF" />
            </svg>
          </div>
        </div>

        <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 24, fontWeight: 700, margin: "0 0 12px", color: "var(--color-foreground)" }}>
          Acesso à Localização
        </h2>
        <p style={{ fontFamily: "var(--font-sans)", fontSize: 15, color: "var(--color-muted-foreground)", margin: "0 0 32px", lineHeight: 1.6, maxWidth: 280 }}>
          Para registrar seu ponto com precisão, precisamos verificar se você está dentro do raio da empresa.
        </p>

        {/* Benefits */}
        <div style={{ width: "100%", textAlign: "left" }}>
          {[
            { icon: "📍", title: "Verificação automática", desc: "Confirme presença sem nenhum esforço" },
            { icon: "🔒", title: "Privacidade garantida", desc: "Localização usada só no registro do ponto" },
            { icon: "📡", title: "Funciona em segundo plano", desc: "Continue trabalhando normalmente" },
          ].map(({ icon, title, desc }) => (
            <div key={title} style={{ display: "flex", gap: 14, alignItems: "flex-start", marginBottom: 18, padding: "14px 16px", backgroundColor: "var(--color-card)", borderRadius: 14, border: "1px solid var(--color-border)" }}>
              <span style={{ fontSize: 22, lineHeight: 1 }}>{icon}</span>
              <div>
                <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: 600, margin: "0 0 3px", color: "var(--color-foreground)" }}>{title}</p>
                <p style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-muted-foreground)", margin: 0 }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <PrimaryButton label="Permitir Localização" onClick={onAllow} icon="📍" />
      <button
        onClick={onDeny}
        style={{ background: "none", border: "none", cursor: "pointer", marginTop: 14, fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)" }}
      >
        Agora não
      </button>
    </div>
  );
}

// ─── Home ─────────────────────────────────────────────────────────────────────
function HomeScreen({ now, checkedIn, checkInTime, userType, onCheckIn, onCheckOut, onEmployees }: {
  now: Date; checkedIn: boolean; checkInTime: string | null;
  userType: UserType; onCheckIn: () => void; onCheckOut: () => void; onEmployees: () => void;
}) {
  const timeStr = formatTime(now);
  const dateStr = capitalize(formatDate(now));

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 16px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
        <div>
          <p style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-muted-foreground)", margin: 0 }}>Bem-vindo,</p>
          <h1 style={{ fontFamily: "var(--font-sans)", fontSize: 20, fontWeight: 700, margin: "2px 0 0" }}>
            {userType === "empresa" ? "Acme Tecnologia" : "Lucas Ferreira"}
          </h1>
        </div>
        <div style={{ width: 44, height: 44, borderRadius: "50%", background: "linear-gradient(135deg, #1A6EFF, #00C896)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: 16, flexShrink: 0 }}>
          {userType === "empresa" ? "AT" : "LF"}
        </div>
      </div>

      {/* Clock */}
      <div style={{ background: "linear-gradient(145deg,#1A6EFF,#0054D4)", borderRadius: 28, padding: "28px 28px", marginBottom: 16, color: "#fff", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: "50%", background: "rgba(255,255,255,0.07)" }} />
        <p style={{ margin: "0 0 6px", fontSize: 12, opacity: 0.75, fontFamily: "var(--font-sans)", letterSpacing: "0.05em", textTransform: "uppercase" }}>Hora atual</p>
        <p style={{ margin: "0 0 4px", fontFamily: "var(--font-sans)", fontSize: 42, fontWeight: 700, letterSpacing: "-1px", lineHeight: 1 }}>{timeStr}</p>
        <p style={{ margin: 0, fontSize: 13, opacity: 0.7, fontFamily: "var(--font-sans)" }}>{dateStr}</p>
        {checkedIn && checkInTime && (
          <div style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.2)", display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#00C896" }} />
            <span style={{ fontSize: 13, opacity: 0.9, fontFamily: "var(--font-sans)" }}>Entrada às <strong>{checkInTime}</strong></span>
          </div>
        )}
      </div>

      {/* Status */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", backgroundColor: checkedIn ? "rgba(0,200,150,0.09)" : "rgba(255,71,87,0.07)", borderRadius: 12, marginBottom: 16, border: `1px solid ${checkedIn ? "rgba(0,200,150,0.22)" : "rgba(255,71,87,0.18)"}` }}>
        <div style={{ width: 9, height: 9, borderRadius: "50%", backgroundColor: checkedIn ? "var(--color-accent)" : "var(--color-danger)", boxShadow: `0 0 0 3px ${checkedIn ? "rgba(0,200,150,0.22)" : "rgba(255,71,87,0.18)"}` }} />
        <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: 600, color: checkedIn ? "#009966" : "#CC2233" }}>
          {checkedIn ? "Dentro do expediente" : "Fora do expediente"}
        </span>
      </div>

      {/* Action */}
      {!checkedIn ? (
        <PrimaryButton label="Registrar Entrada" onClick={onCheckIn} color="var(--color-accent)" icon="↗" />
      ) : (
        <PrimaryButton label="Registrar Saída" onClick={onCheckOut} color="var(--color-danger)" icon="↙" />
      )}

      {/* Company quick actions */}
      {userType === "empresa" && (
        <button onClick={onEmployees} style={{ width: "100%", marginTop: 12, padding: "14px 18px", backgroundColor: "var(--color-card)", border: "1.5px solid var(--color-border)", borderRadius: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 20 }}>👥</span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: 600, color: "var(--color-foreground)" }}>Colaboradores ativos</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 15, fontWeight: 700, color: "var(--color-primary)" }}>4</span>
            <span style={{ color: "var(--color-muted-foreground)" }}>›</span>
          </div>
        </button>
      )}

      {/* Today summary */}
      <div style={{ backgroundColor: "var(--color-card)", borderRadius: 20, padding: "18px 20px", marginTop: 12, border: "1px solid var(--color-border)" }}>
        <p style={{ margin: "0 0 14px", fontFamily: "var(--font-sans)", fontSize: 12, fontWeight: 700, color: "var(--color-muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Resumo de hoje</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          {[{ label: "Entrada", value: checkInTime ?? "—" }, { label: "Saída", value: "—" }, { label: "Horas", value: "0h 00m" }].map(({ label, value }) => (
            <div key={label} style={{ textAlign: "center" }}>
              <p style={{ margin: "0 0 4px", fontFamily: "var(--font-sans)", fontSize: 17, fontWeight: 700 }}>{value}</p>
              <p style={{ margin: 0, fontSize: 12, color: "var(--color-muted-foreground)", fontFamily: "var(--font-sans)" }}>{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Confirm ──────────────────────────────────────────────────────────────────
function ConfirmScreen({ type, time, onConfirm, onCancel }: { type: "checkin" | "checkout"; time: string; onConfirm: () => void; onCancel: () => void }) {
  const isIn = type === "checkin";
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "32px 24px 24px" }}>
      <BackButton onClick={onCancel} label="Cancelar" />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <div style={{ width: 100, height: 100, borderRadius: "50%", backgroundColor: isIn ? "rgba(0,200,150,0.1)" : "rgba(255,71,87,0.09)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 24, border: `2px solid ${isIn ? "rgba(0,200,150,0.28)" : "rgba(255,71,87,0.22)"}` }}>
          <span style={{ fontSize: 40 }}>{isIn ? "↗" : "↙"}</span>
        </div>
        <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 24, fontWeight: 700, margin: "0 0 10px" }}>{isIn ? "Registrar Entrada" : "Registrar Saída"}</h2>
        <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)", margin: "0 0 28px", lineHeight: 1.5 }}>
          {isIn ? "Confirme sua entrada no expediente." : "Confirme sua saída do expediente."}<br />
          Horário: <strong style={{ color: "var(--color-foreground)" }}>{time}</strong>
        </p>
        <div style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 20, padding: "20px 32px", marginBottom: 32, width: "100%" }}>
          <p style={{ margin: "0 0 4px", fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--color-muted-foreground)" }}>{isIn ? "Horário de entrada" : "Horário de saída"}</p>
          <p style={{ margin: 0, fontFamily: "var(--font-sans)", fontSize: 36, fontWeight: 700, letterSpacing: "-1px" }}>{time}</p>
        </div>
      </div>
      <PrimaryButton label={`Confirmar ${isIn ? "Entrada" : "Saída"}`} onClick={onConfirm} color={isIn ? "var(--color-accent)" : "var(--color-danger)"} />
    </div>
  );
}

// ─── Success ──────────────────────────────────────────────────────────────────
function SuccessScreen({ type, time, checkInTime, onDone }: { type: "checkin" | "checkout"; time: string; checkInTime?: string | null; onDone: () => void }) {
  const isIn = type === "checkin";
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "32px 24px", textAlign: "center" }}>
      <div style={{ width: 110, height: 110, borderRadius: "50%", backgroundColor: isIn ? "var(--color-accent)" : "var(--color-danger)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 24, boxShadow: `0 12px 40px ${isIn ? "rgba(0,200,150,0.4)" : "rgba(255,71,87,0.4)"}` }}>
        <svg width="44" height="44" viewBox="0 0 44 44" fill="none">
          <path d="M10 22L18 30L34 14" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 24, fontWeight: 700, margin: "0 0 8px" }}>{isIn ? "Entrada Registrada!" : "Saída Registrada!"}</h2>
      <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)", margin: "0 0 32px" }}>Ponto registrado com sucesso.</p>
      <div style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 24, padding: "22px 28px", width: "100%", marginBottom: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: !isIn && checkInTime ? 16 : 0 }}>
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)" }}>{isIn ? "Entrada" : "Saída"}</span>
          <span style={{ fontFamily: "var(--font-sans)", fontSize: 22, fontWeight: 700 }}>{time}</span>
        </div>
        {!isIn && checkInTime && (
          <>
            <div style={{ height: 1, backgroundColor: "var(--color-border)", margin: "0 0 16px" }} />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)" }}>Entrada</span>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 17, fontWeight: 600, color: "var(--color-muted-foreground)" }}>{checkInTime}</span>
            </div>
          </>
        )}
      </div>
      <PrimaryButton label="Voltar ao Início" onClick={onDone} />
    </div>
  );
}

// ─── History ──────────────────────────────────────────────────────────────────
function HistoryScreen({ onBack }: { onBack: () => void }) {
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 22 }}>
        <button onClick={onBack} style={{ width: 36, height: 36, borderRadius: 11, border: "1px solid var(--color-border)", background: "var(--color-card)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
        <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 20, fontWeight: 700, margin: 0 }}>Histórico</h2>
      </div>
      <div style={{ background: "linear-gradient(145deg,#1A6EFF,#0054D4)", borderRadius: 24, padding: "22px 24px", marginBottom: 18, color: "#fff", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -30, right: -30, width: 120, height: 120, borderRadius: "50%", background: "rgba(255,255,255,0.07)" }} />
        <p style={{ margin: "0 0 14px", fontSize: 12, opacity: 0.75, fontFamily: "var(--font-sans)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Setembro 2026</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          {[{ label: "Dias", value: "5" }, { label: "Total", value: "46h 46m" }, { label: "Atrasos", value: "1" }].map(({ label, value }) => (
            <div key={label}>
              <p style={{ margin: "0 0 2px", fontFamily: "var(--font-sans)", fontSize: 20, fontWeight: 700 }}>{value}</p>
              <p style={{ margin: 0, fontSize: 11, opacity: 0.72, fontFamily: "var(--font-sans)" }}>{label}</p>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {RECORDS.map(r => (
          <div key={r.date} style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 16, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <p style={{ margin: "0 0 4px", fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: 600 }}>{r.date}</p>
              <p style={{ margin: 0, fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-muted-foreground)" }}>{r.entry} → {r.exit}</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 15, fontWeight: 700 }}>{r.hours}</span>
              <div style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: r.status === "ok" ? "var(--color-accent)" : "var(--color-danger)" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Notifications ────────────────────────────────────────────────────────────
function NotificationsScreen({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState(NOTIFICATIONS);

  const markAllRead = () => setItems(prev => prev.map(n => ({ ...n, read: true })));

  const iconMap: Record<string, { bg: string; emoji: string }> = {
    alert: { bg: "rgba(255,71,87,0.1)", emoji: "⚠️" },
    info: { bg: "rgba(26,110,255,0.08)", emoji: "ℹ️" },
    success: { bg: "rgba(0,200,150,0.1)", emoji: "✅" },
  };

  const unreadCount = items.filter(n => !n.read).length;

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={onBack} style={{ width: 36, height: 36, borderRadius: 11, border: "1px solid var(--color-border)", background: "var(--color-card)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 20, fontWeight: 700, margin: 0 }}>Notificações</h2>
          {unreadCount > 0 && (
            <div style={{ backgroundColor: "var(--color-danger)", color: "#fff", borderRadius: 20, padding: "2px 8px", fontFamily: "var(--font-sans)", fontSize: 12, fontWeight: 700 }}>{unreadCount}</div>
          )}
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} style={{ background: "none", border: "none", cursor: "pointer", fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-primary)", fontWeight: 600 }}>
            Marcar todas lidas
          </button>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map(n => {
          const { bg, emoji } = iconMap[n.type];
          return (
            <div
              key={n.id}
              onClick={() => setItems(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))}
              style={{
                backgroundColor: n.read ? "var(--color-card)" : "rgba(26,110,255,0.04)",
                border: `1px solid ${n.read ? "var(--color-border)" : "rgba(26,110,255,0.18)"}`,
                borderRadius: 16, padding: "14px 16px",
                display: "flex", alignItems: "flex-start", gap: 14,
                cursor: "pointer", transition: "all 0.15s",
              }}
            >
              <div style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>
                {emoji}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
                  <p style={{ fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: n.read ? 600 : 700, margin: 0, color: "var(--color-foreground)" }}>{n.title}</p>
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--color-muted-foreground)", flexShrink: 0, marginLeft: 8 }}>{n.time}</span>
                </div>
                <p style={{ fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-muted-foreground)", margin: 0, lineHeight: 1.4 }}>{n.body}</p>
              </div>
              {!n.read && <div style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "var(--color-primary)", flexShrink: 0, marginTop: 4 }} />}
            </div>
          );
        })}
      </div>

      {unreadCount === 0 && (
        <p style={{ textAlign: "center", fontFamily: "var(--font-sans)", fontSize: 14, color: "var(--color-muted-foreground)", marginTop: 12 }}>
          Tudo em dia ✓
        </p>
      )}
    </div>
  );
}

// ─── Map ──────────────────────────────────────────────────────────────────────
function MapScreen({ onBack }: { onBack: () => void }) {
  const [radius, setRadius] = useState(150);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2 + 20;

    ctx.clearRect(0, 0, W, H);

    // Map background
    ctx.fillStyle = "#EDF0F5";
    ctx.fillRect(0, 0, W, H);

    // Grid (blocks)
    const blocks = [
      { x: 30, y: 40, w: 120, h: 80 },
      { x: 170, y: 40, w: 80, h: 80 },
      { x: 280, y: 60, w: 60, h: 60 },
      { x: 30, y: 150, w: 80, h: 100 },
      { x: 130, y: 160, w: 100, h: 70 },
      { x: 250, y: 140, w: 90, h: 90 },
      { x: 30, y: 280, w: 140, h: 80 },
      { x: 200, y: 280, w: 140, h: 80 },
      { x: 30, y: 380, w: 100, h: 100 },
      { x: 150, y: 380, w: 80, h: 70 },
      { x: 260, y: 370, w: 80, h: 90 },
    ];

    blocks.forEach(b => {
      ctx.fillStyle = "#D8DCE6";
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 4);
      ctx.fill();
    });

    // Roads (horizontal)
    ctx.fillStyle = "#FFFFFF";
    [130, 255, 365].forEach(y => ctx.fillRect(0, y, W, 24));
    [0, 120, 230, 345].forEach(x => ctx.fillRect(x, 0, 20, H));

    // Road markings
    ctx.strokeStyle = "#C8CDD8";
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 1;
    [130 + 12, 255 + 12, 365 + 12].forEach(y => {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    });
    ctx.setLineDash([]);

    // Trees (dots)
    [[55, 132], [180, 132], [300, 132], [55, 257], [200, 257]].forEach(([tx, ty]) => {
      ctx.fillStyle = "#9CC47A";
      ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI * 2); ctx.fill();
    });

    // Radius circle
    const scale = radius / 100;
    const displayRadius = 80 * scale;

    // Filled area
    ctx.beginPath();
    ctx.arc(cx, cy, displayRadius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(26,110,255,0.12)";
    ctx.fill();

    // Border
    ctx.beginPath();
    ctx.arc(cx, cy, displayRadius, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(26,110,255,0.6)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Radius label
    ctx.fillStyle = "rgba(26,110,255,0.9)";
    ctx.font = "bold 11px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${radius}m`, cx + displayRadius * 0.7, cy - displayRadius * 0.7);

    // Pin shadow
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 10, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fill();

    // Pin body
    const pinH = 36;
    const pinW = 24;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 2);
    ctx.lineTo(cx - pinW / 2, cy - pinH * 0.65);
    ctx.bezierCurveTo(cx - pinW / 2, cy - pinH - 4, cx + pinW / 2, cy - pinH - 4, cx + pinW / 2, cy - pinH * 0.65);
    ctx.closePath();
    ctx.fillStyle = "#1A6EFF";
    ctx.fill();

    // Pin highlight
    ctx.beginPath();
    ctx.arc(cx, cy - pinH * 0.72, pinW * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fill();

    // User location dot
    const ux = cx + 30, uy = cy + 40;
    ctx.beginPath(); ctx.arc(ux, uy, 10, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,200,150,0.2)"; ctx.fill();
    ctx.beginPath(); ctx.arc(ux, uy, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#00C896"; ctx.fill();
    ctx.beginPath(); ctx.arc(ux, uy, 3, 0, Math.PI * 2);
    ctx.fillStyle = "white"; ctx.fill();

  }, [radius]);

  return (
    <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "0 24px 16px" }}>
        <button onClick={onBack} style={{ width: 36, height: 36, borderRadius: 11, border: "1px solid var(--color-border)", background: "var(--color-card)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
        <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 20, fontWeight: 700, margin: 0 }}>Mapa da Empresa</h2>
      </div>

      {/* Map canvas */}
      <div style={{ position: "relative", margin: "0 0 0 0", flex: "0 0 auto" }}>
        <canvas ref={canvasRef} width={390} height={480} style={{ display: "block", width: "100%", height: 480 }} />

        {/* Overlay badges */}
        <div style={{ position: "absolute", top: 12, left: 12, backgroundColor: "var(--color-card)", borderRadius: 12, padding: "8px 12px", boxShadow: "0 4px 16px rgba(0,0,0,0.12)", border: "1px solid var(--color-border)" }}>
          <p style={{ margin: 0, fontFamily: "var(--font-sans)", fontSize: 12, fontWeight: 700, color: "var(--color-foreground)" }}>Acme Tecnologia</p>
          <p style={{ margin: "2px 0 0", fontFamily: "var(--font-sans)", fontSize: 11, color: "var(--color-muted-foreground)" }}>Av. Paulista, 1000</p>
        </div>

        <div style={{ position: "absolute", top: 12, right: 12, backgroundColor: "var(--color-card)", borderRadius: 12, padding: "8px 12px", boxShadow: "0 4px 16px rgba(0,0,0,0.12)", border: "1px solid var(--color-border)", display: "flex", gap: 14 }}>
          {[
            { color: "#1A6EFF", label: "Empresa" },
            { color: "#00C896", label: "Você" },
          ].map(({ color, label }) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: color }} />
              <span style={{ fontFamily: "var(--font-sans)", fontSize: 11, color: "var(--color-muted-foreground)" }}>{label}</span>
            </div>
          ))}
        </div>

        {/* Inside/outside badge */}
        <div style={{ position: "absolute", bottom: 14, left: "50%", transform: "translateX(-50%)", backgroundColor: "var(--color-accent)", borderRadius: 20, padding: "8px 16px", boxShadow: "0 4px 16px rgba(0,200,150,0.35)" }}>
          <p style={{ margin: 0, fontFamily: "var(--font-sans)", fontSize: 13, fontWeight: 700, color: "#fff" }}>✓ Dentro do raio de alcance</p>
        </div>
      </div>

      {/* Controls */}
      <div style={{ padding: "20px 24px", backgroundColor: "var(--color-card)", borderTop: "1px solid var(--color-border)", flex: 1 }}>
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 14, fontWeight: 600, color: "var(--color-foreground)" }}>Raio de alcance</span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 15, fontWeight: 700, color: "var(--color-primary)" }}>{radius}m</span>
          </div>
          <input
            type="range" min="50" max="500" step="25"
            value={radius}
            onChange={e => setRadius(Number(e.target.value))}
            style={{ width: "100%", accentColor: "var(--color-primary)", height: 4 }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 11, color: "var(--color-muted-foreground)" }}>50m</span>
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 11, color: "var(--color-muted-foreground)" }}>500m</span>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {[
            { label: "Colaboradores no local", value: "3/4", color: "var(--color-accent)" },
            { label: "Distância até a empresa", value: "42m", color: "var(--color-primary)" },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ backgroundColor: "var(--color-background)", borderRadius: 14, padding: "14px 16px", border: "1px solid var(--color-border)" }}>
              <p style={{ margin: "0 0 4px", fontFamily: "var(--font-sans)", fontSize: 20, fontWeight: 700, color }}>{value}</p>
              <p style={{ margin: 0, fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--color-muted-foreground)", lineHeight: 1.3 }}>{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Company Employees ────────────────────────────────────────────────────────
function CompanyEmployeesScreen({ onBack, onAdd }: { onBack: () => void; onAdd: () => void }) {
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={onBack} style={{ width: 36, height: 36, borderRadius: 11, border: "1px solid var(--color-border)", background: "var(--color-card)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <h2 style={{ fontFamily: "var(--font-sans)", fontSize: 20, fontWeight: 700, margin: 0 }}>Colaboradores</h2>
        </div>
        <button
          onClick={onAdd}
          style={{ padding: "8px 14px", backgroundColor: "var(--color-primary)", color: "#fff", border: "none", borderRadius: 12, fontFamily: "var(--font-sans)", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
        >
          + Adicionar
        </button>
      </div>

      {/* Invite code card */}
      <div style={{ background: "linear-gradient(135deg,#1A6EFF,#0054D4)", borderRadius: 20, padding: "18px 20px", marginBottom: 20, color: "#fff" }}>
        <p style={{ margin: "0 0 4px", fontFamily: "var(--font-sans)", fontSize: 12, opacity: 0.75, textTransform: "uppercase", letterSpacing: "0.05em" }}>Código de convite da empresa</p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <p style={{ margin: 0, fontFamily: "var(--font-sans)", fontSize: 28, fontWeight: 800, letterSpacing: "4px" }}>ACM-47X</p>
          <button style={{ padding: "8px 14px", backgroundColor: "rgba(255,255,255,0.2)", border: "none", borderRadius: 10, color: "#fff", fontFamily: "var(--font-sans)", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            Copiar
          </button>
        </div>
        <p style={{ margin: "8px 0 0", fontFamily: "var(--font-sans)", fontSize: 12, opacity: 0.7 }}>Compartilhe com colaboradores para vinculá-los à sua empresa</p>
      </div>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: 18 }}>
        <svg style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }} width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="var(--color-muted-foreground)" strokeWidth="1.5" />
          <path d="M11 11L14 14" stroke="var(--color-muted-foreground)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          type="text" placeholder="Buscar colaborador..."
          style={{ width: "100%", padding: "12px 14px 12px 38px", border: "1.5px solid var(--color-border)", borderRadius: 12, fontFamily: "var(--font-sans)", fontSize: 14, backgroundColor: "var(--color-card)", color: "var(--color-foreground)", outline: "none", boxSizing: "border-box" }}
        />
      </div>

      {/* Employee list */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {EMPLOYEES.map(emp => (
          <div key={emp.id} style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 16, padding: "14px 16px", display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 46, height: 46, borderRadius: "50%", background: emp.status === "active" ? "linear-gradient(135deg,#1A6EFF,#00C896)" : "var(--color-muted)", display: "flex", alignItems: "center", justifyContent: "center", color: emp.status === "active" ? "#fff" : "var(--color-muted-foreground)", fontFamily: "var(--font-sans)", fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
              {emp.avatar}
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: "0 0 3px", fontFamily: "var(--font-sans)", fontSize: 15, fontWeight: 600, color: "var(--color-foreground)" }}>{emp.name}</p>
              <p style={{ margin: 0, fontFamily: "var(--font-sans)", fontSize: 13, color: "var(--color-muted-foreground)" }}>{emp.role}</p>
            </div>
            <div style={{ display: "flex", flex: "0 0 auto", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: emp.status === "active" ? "var(--color-accent)" : "var(--color-muted-foreground)" }} />
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 12, color: "var(--color-muted-foreground)" }}>
                  {emp.status === "active" ? "Ativo" : "Inativo"}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Bottom Nav ───────────────────────────────────────────────────────────────
function BottomNav({ active, userType, unread, onHome, onHistory, onNotifications, onMap, onEmployees }: {
  active: string; userType: UserType; unread: number;
  onHome: () => void; onHistory: () => void; onNotifications: () => void; onMap: () => void; onEmployees: () => void;
}) {
  const items = [
    {
      id: "home", label: "Início", onClick: onHome,
      icon: (c: string) => (
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <path d="M2 9L11 2L20 9V19C20 19.6 19.6 20 19 20H14V15H8V20H3C2.4 20 2 19.6 2 19V9Z" stroke={c} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
        </svg>
      ),
    },
    {
      id: "history", label: "Histórico", onClick: onHistory,
      icon: (c: string) => (
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <circle cx="11" cy="11" r="9" stroke={c} strokeWidth="1.8" />
          <path d="M11 6V11L14 14" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      id: "notifications", label: "Avisos", onClick: onNotifications,
      icon: (c: string) => (
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <path d="M11 3C7.7 3 5 5.7 5 9V14L3 16H19L17 14V9C17 5.7 14.3 3 11 3Z" stroke={c} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
          <path d="M9 16C9 17.1 9.9 18 11 18C12.1 18 13 17.1 13 16" stroke={c} strokeWidth="1.8" />
        </svg>
      ),
      badge: unread,
    },
    {
      id: "map", label: "Mapa", onClick: onMap,
      icon: (c: string) => (
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <path d="M11 2C7.7 2 5 4.7 5 8C5 13 11 20 11 20C11 20 17 13 17 8C17 4.7 14.3 2 11 2Z" stroke={c} strokeWidth="1.8" strokeLinejoin="round" fill="none" />
          <circle cx="11" cy="8" r="2.5" stroke={c} strokeWidth="1.8" />
        </svg>
      ),
    },
    ...(userType === "empresa" ? [{
      id: "company_employees", label: "Equipe", onClick: onEmployees,
      icon: (c: string) => (
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <circle cx="9" cy="7" r="3.5" stroke={c} strokeWidth="1.8" />
          <path d="M2 19C2 15.7 5.1 13 9 13" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="16" cy="9" r="2.5" stroke={c} strokeWidth="1.8" />
          <path d="M13 19C13 16.8 14.3 15 16 15C17.7 15 19 16.8 19 19" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ),
    }] : []),
  ];

  return (
    <div style={{ backgroundColor: "var(--color-card)", borderTop: "1px solid var(--color-border)", display: "flex", alignItems: "center", justifyContent: "space-around", padding: "8px 0 0", flexShrink: 0 }}>
      {items.map(({ id, label, onClick, icon, badge }) => {
        const isActive = active === id;
        const color = isActive ? "var(--color-primary)" : "var(--color-muted-foreground)";
        return (
          <button
            key={id}
            onClick={onClick}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, background: "none", border: "none", cursor: "pointer", color, padding: "6px 12px", borderRadius: 12, position: "relative" }}
          >
            {icon(isActive ? "#1A6EFF" : "#6B7A92")}
            {badge != null && badge > 0 && (
              <div style={{ position: "absolute", top: 2, right: 8, width: 16, height: 16, borderRadius: "50%", backgroundColor: "var(--color-danger)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontFamily: "var(--font-sans)", fontSize: 10, fontWeight: 700, color: "#fff" }}>{badge}</span>
              </div>
            )}
            <span style={{ fontFamily: "var(--font-sans)", fontSize: 10, fontWeight: isActive ? 700 : 500 }}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
