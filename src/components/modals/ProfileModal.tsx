import { useEffect, useState } from "react";
import { usePlayer } from "../../stores/playerStore";
import { useUI } from "../../stores/uiStore";
import { AVATARS, Avatar, PLAYER_COLORS } from "../players/avatars";
import { Modal } from "../ui/Modal";

export function ProfileModal() {
  const profile = usePlayer((s) => s.profile);
  const setProfile = usePlayer((s) => s.setProfile);
  const open = useUI((s) => s.showProfile) || !profile;
  const set = useUI((s) => s.set);
  const [name, setName] = useState(profile?.name ?? "");
  const [avatar, setAvatar] = useState(profile?.avatar ?? "capitao");
  const [color, setColor] = useState(profile?.color ?? PLAYER_COLORS[0]);

  useEffect(() => {
    if (open && profile) {
      setName(profile.name);
      setAvatar(profile.avatar);
      setColor(profile.color);
    }
  }, [open, profile]);

  const valid = name.trim().length >= 2;
  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!valid) return;
    setProfile({ name: name.trim().slice(0, 18), avatar, color });
    set({ showProfile: false });
  };

  return (
    <Modal
      open={open}
      onClose={() => set({ showProfile: false })}
      closable={!!profile}
      title={profile ? "Seu pirata" : "Bem-vindo a bordo!"}
      footer={
        <button className="btn btn-gold" disabled={!valid} onClick={() => submit()}>
          {profile ? "Salvar" : "Embarcar como convidado"}
        </button>
      }
    >
      <form onSubmit={submit} className="text-wood-dark">
        <div className="flex items-center gap-4">
          <Avatar id={avatar} color={color} size={84} />
          <label className="flex-1">
            <span className="block text-sm font-extrabold">Nome ou apelido</span>
            <input
              id="nome-pirata"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={18}
              placeholder="Ex.: Pedro Barba-Ruiva"
              className="mt-1 w-full rounded-xl border-2 border-wood bg-cream px-3 py-2.5 text-base font-bold outline-none focus:border-gold"
              autoFocus
            />
          </label>
        </div>
        <div className="mt-4 text-sm font-extrabold">Escolha seu avatar</div>
        <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
          {AVATARS.map((a) => (
            <button
              type="button"
              key={a.id}
              onClick={() => setAvatar(a.id)}
              className={`flex flex-col items-center rounded-xl p-1 text-[11px] font-bold leading-tight ${avatar === a.id ? "bg-gold/40 ring-2 ring-wood-dark" : "hover:bg-gold/20"}`}
              aria-pressed={avatar === a.id}
            >
              <Avatar id={a.id} color={color} size={52} />
              <span className="mt-0.5 text-center">{a.label}</span>
            </button>
          ))}
        </div>
        <div className="mt-4 text-sm font-extrabold">Cor de identificação</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {PLAYER_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setColor(c)}
              aria-label={`Cor ${c}`}
              aria-pressed={color === c}
              className="h-11 w-11 rounded-full border-4"
              style={{ background: c, borderColor: color === c ? "#211713" : "transparent", boxShadow: color === c ? "0 0 0 2px #E9B44C" : undefined }}
            />
          ))}
        </div>
        <p className="mt-4 text-sm opacity-75">Sem cadastro, e-mail ou senha. Suas escolhas ficam salvas só neste aparelho.</p>
      </form>
    </Modal>
  );
}
