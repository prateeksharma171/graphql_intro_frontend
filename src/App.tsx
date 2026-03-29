import { useState, useRef, useEffect } from "react";
import { CREATE_USER, DELETE_USER, GET_USERS, UPDATE_USER } from "./graphql/query/users";
import { useMutation, useQuery } from "@apollo/client/react";
import { Loader, View } from "lucide-react";
import { getVisiblePages } from "./utils/helper";

// ── Types ──────────────────────────────────────────────────────────────────
type Status = "Active" | "Inactive";
type Role = "ADMIN" | "USER";

type UserResponse = {
  _id: string;
  name: string;
  email: string;
  password: string;
  role: string;
  googleId: string;
  avatar: string;
  age: number;
  createdAt: number;
  updatedAt: number;
};

type UsersResponse = {
  users: {
    success: boolean;
    message: string;
    user: UserResponse[];
    total: number;
  };
};

type CreateUserResponse = {
  createUser: {
    success: boolean;
    message: string;
    user: UserResponse;
  };
};

type UpdateUserResponse = {
  updateUser: {
    success: boolean;
    message: string;
    user: UserResponse;
  };
};

type DeleteUserResponse = {
  deleteUser: {
    success: boolean;
    message: string;
  };
};

interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  department: string;
  status: Status;
}

interface FormState {
  name: string;
  email: string;
  role: Role;
  password: string;
  age: number;
}

interface FormErrors {
  name?: string;
  email?: string;
  age?: string;
  role?: string;
  password?: string;
}

// ── Constants ──────────────────────────────────────────────────────────────
const ROLES: Role[] = ["ADMIN", "USER"];

const AVATAR_STYLES = [
  { bg: "bg-black", text: "text-white" },
  { bg: "bg-white border-2 border-black", text: "text-black" },
  { bg: "bg-zinc-800", text: "text-white" },
  { bg: "bg-zinc-200", text: "text-black" },
  { bg: "bg-zinc-600", text: "text-white" },
  { bg: "bg-zinc-100", text: "text-black" },
];

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  role: "ADMIN",
  password: "",
  age: 0,
};

// ── Helpers ────────────────────────────────────────────────────────────────
function getInitials(name: string): string {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

// ── Sub-components ─────────────────────────────────────────────────────────
function Avatar({ name, id }: { name: string; id: number }) {
  const style = AVATAR_STYLES[id % AVATAR_STYLES.length];
  return (
    <div
      className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold tracking-wider ${style.bg} ${style.text}`}
      style={{ fontFamily: "'DM Mono', monospace" }}
    >
      {getInitials(name)}
    </div>
  );
}

function Toast({ message, visible }: { message: string; visible: boolean }) {
  return (
    <div
      className={`fixed bottom-6 right-6 z-50 bg-black text-white px-5 py-3 text-xs tracking-widest uppercase transition-all duration-300 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3 pointer-events-none"
        }`}
      style={{ fontFamily: "'DM Mono', monospace" }}
    >
      {message}
    </div>
  );
}

function EditModal({
  user,
  onClose,
  onSave,
  updateUserLoading,
}: {
  user: UserResponse;
  onClose: () => void;
  onSave: (user: any, userId: string) => void;
  updateUserLoading: boolean;
}) {
  const [form, setForm] = useState<EditableUserFields>({
    name: "",
    email: "",
    role: "",
    age: 0,
    password: "",
  });

  useEffect(() => {
    setForm({
      name: user.name,
      email: user.email,
      role: user.role.toUpperCase(),
      age: user.age,
      password: "",
    });
  }, [user]);

  type EditableUserFields = Pick<
    UserResponse,
    "name" | "email" | "role" | "age" | "password"
  >;


  const set =
    (k: keyof EditableUserFields) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setForm((f) => ({
          ...f,
          [k]:
            k === "age"
              ? Number(e.target.value)
              : e.target.value,
        }));

  const fields: Array<[string, keyof EditableUserFields, string]> = [
    ["Full Name", "name", "text"],
    ["Email", "email", "email"],
    ["Age", "age", "number"],
  ];

  const selects: Array<[string, keyof EditableUserFields, string[]]> = [
    ["Role", "role", ROLES],
  ];

  return (
    <div
      className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border-2 border-black w-full max-w-md p-8 shadow-[8px_8px_0_#000]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-7">
          <h2 className="text-2xl font-black" style={{ fontFamily: "'Playfair Display', serif" }}>
            Edit User
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 border-2 border-black flex items-center justify-center text-lg font-bold leading-none hover:bg-black hover:text-white transition-colors"
          >
            ×
          </button>
        </div>

        <div className="space-y-4">
          {fields.map(([label, key, type]) => (
            <div key={key}>
              <label
                className="block text-xs uppercase tracking-widest text-zinc-400 mb-1"
                style={{ fontFamily: "'DM Mono', monospace" }}
              >
                {label}
              </label>
              <input
                type={type}
                value={form[key]}
                onChange={set(key)}
                className="w-full border-2 border-zinc-200 px-4 py-2.5 text-sm focus:border-black focus:shadow-[3px_3px_0_#000] outline-none transition-all"
              />
            </div>
          ))}

          {selects.map(([label, key, opts]) => (
            <div key={key}>
              <label
                className="block text-xs uppercase tracking-widest text-zinc-400 mb-1"
                style={{ fontFamily: "'DM Mono', monospace" }}
              >
                {label}
              </label>
              <select
                value={form[key]}
                onChange={set(key)}
                className="w-full border-2 border-zinc-200 px-4 py-2.5 text-sm bg-white focus:border-black focus:shadow-[3px_3px_0_#000] outline-none transition-all"
              >
                {opts.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div className="flex gap-3 mt-8">
          <button
            onClick={() => onSave(form, user?._id)}
            className="flex-1 bg-black text-white py-3 text-xs uppercase tracking-widest border-2 border-black shadow-[3px_3px_0_#555] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#555] transition-all"
            style={{ fontFamily: "'DM Mono', monospace" }}
            disabled={updateUserLoading}
          >
            {updateUserLoading ? <Spinner size={24} color="#fff" /> : "Save Changes"}
          </button>
          <button
            onClick={onClose}
            className="flex-1 border-2 border-black py-3 text-xs uppercase tracking-widest hover:bg-zinc-100 transition-colors"
            style={{ fontFamily: "'DM Mono', monospace" }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function UserRow({
  user,
  onEdit,
  onDelete,
  index,
  deletingId,
  updateId,
}: {
  user: UserResponse;
  onEdit: (user: UserResponse) => void;
  onDelete: (id: number | string | null) => void;
  index: number;
  deletingId: string | number | null;
  updateId: string | number | null;
}) {
  const isDeleting = deletingId === user._id;
  const isUpdating = updateId === user._id;
  return (
    <div
      className="grid grid-cols-12 items-center bg-white border-2 border-black px-4 py-3 -mt-[2px] group hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#000] hover:z-10 relative transition-all duration-150"
      style={{ animation: "fadeUp 0.3s ease both", animationDelay: `${index * 0.04}s` }}
    >
      {/* Name */}
      <div className="col-span-5 sm:col-span-4 flex items-center gap-3 min-w-0">
        <Avatar name={user.name} id={index} />
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">{user.name}</p>
          <p className="text-xs text-zinc-400 truncate" style={{ fontFamily: "'DM Mono', monospace" }}>
            {user.email}
          </p>
        </div>
      </div>

      {/* Role */}
      <div className="hidden sm:block col-span-2">
        <span
          className="text-xs border border-black px-2 py-0.5 rounded-full uppercase tracking-wider"
          style={{ fontFamily: "'DM Mono', monospace" }}
        >
          {user.role}
        </span>
      </div>

      {/* Status */}
      <div className="hidden sm:flex col-span-2 items-center gap-2">
        <span
          className={`w-1.5 h-1.5 rounded-full ${user.age ? "bg-black" : "bg-zinc-300"}`}
        />
        <span className="text-xs text-zinc-600" style={{ fontFamily: "'DM Mono', monospace" }}>
          {user.age ?? "Not Set"}
        </span>
      </div>

      {/* Dept */}
      <div
        className="hidden sm:block col-span-2 text-xs text-zinc-400 truncate"
        style={{ fontFamily: "'DM Mono', monospace" }}
      >
        {new Date(Number(user.createdAt)).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}
      </div>

      {/* Actions */}
      <div className="col-span-7 sm:col-span-2 flex justify-end gap-1.5">
        <button
          onClick={() => onEdit(user)}
          className="w-8 h-8 border border-zinc-200 flex items-center justify-center hover:border-black hover:bg-zinc-50 transition-all"
          title="Edit"
          disabled={isUpdating}
        >
          {isUpdating ? <Loader size={13} color="black" /> : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>}
        </button>
        <button
          onClick={() => onDelete(user._id)}
          className="w-8 h-8 border border-zinc-200 flex items-center justify-center hover:border-black hover:bg-black hover:text-white transition-all"
          title="Delete"
          disabled={isDeleting}
        >
          {isDeleting ? <Loader size={13} color="#fff" /> : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
            <path d="M10 11v6M14 11v6M9 6V4h6v2" />
          </svg>}
        </button>
      </div>
    </div>
  );
}

const Spinner = ({ size, color }: { size: number, color: string }) => (
  <div className="flex items-center justify-center">
    <Loader className="animate-spin" size={size} color={color} />
  </div>
);

// ── Main Page ──────────────────────────────────────────────────────────────
export default function UserManagement() {
  const [search, setSearch] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [page, setPage] = useState(1);
  const { data: usersData, loading: usersLoading, error: usersError, refetch } = useQuery<UsersResponse>(GET_USERS, {
    variables: {
      search: debouncedSearch,
      role: filterRole || null,
      sort: filterStatus || "latest",
      page,
      limit: 10,
    },
  });
  const [createUser, { loading: createUserLoading }] = useMutation<CreateUserResponse>(CREATE_USER);
  const [updateUser, { loading: updateUserLoading }] = useMutation<UpdateUserResponse>(UPDATE_USER);
  const [deleteUser] = useMutation<DeleteUserResponse>(DELETE_USER);
  const [deletingId, setDeletingId] = useState<string | number | null>(null);
  const [updateId, setUpdateId] = useState<string | number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [editUser, setEditUser] = useState<UserResponse | null>(null);
  const [toast, setToast] = useState<{ msg: string; visible: boolean }>({ msg: "", visible: false });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const total = usersData?.users?.total || 0;
  const limit = 10;
  const totalPages = Math.ceil(total / limit);
  const { pages, start, end } = getVisiblePages(page, totalPages);

  const showToast = (msg: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ msg, visible: true });
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2500);
  };

  const setField =
    (k: keyof FormState) =>
      (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setForm((f) => ({ ...f, [k]: e.target.value }));
        setErrors((er) => ({ ...er, [k]: "" }));
      };

  const validate = (): FormErrors => {
    const e: FormErrors = {};
    if (!form.name.trim()) e.name = "Required";
    if (!form.email.trim()) e.email = "Required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Invalid email";
    if (!form.age) {
      e.age = "Required";
    }
    if (!form.password) {
      e.password = "Required";
    }
    if (!form.role) {
      e.role = "Required";
    }
    return e;
  };

  const handleAdd = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    try {
      const res = await createUser({
        variables: {
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          age: Number(form.age),
        },
        refetchQueries: [
          {
            query: GET_USERS,
            variables: {
              search: debouncedSearch,
              role: filterRole || null,
              sort: filterStatus || "latest",
              page,
              limit: 10,
            },
          },
        ],
        awaitRefetchQueries: true,
      });

      if (res.data?.createUser.success) {
        showToast(`✓ User ${form.name} added successfully`);
        setForm(EMPTY_FORM);
      } else {
        showToast(`✗ ${res.data?.createUser.message}`);
      }
    } catch (error: any) {
      console.log(error.message);
    }
  };

  const handleDelete = async (id: number | string | null) => {
    try {
      setDeletingId(id);
      const res = await deleteUser({
        variables: {
          id,
        },
        refetchQueries: [
          {
            query: GET_USERS,
            variables: {
              search: debouncedSearch,
              role: filterRole || null,
              sort: filterStatus || "latest",
              page,
              limit: 10,
            },
          },
        ],
        awaitRefetchQueries: true,
      });

      if (res.data?.deleteUser.success) {
        showToast("✓ User removed");
      } else {
        showToast(`✗ ${res.data?.deleteUser.message}`);
      }
    } catch (error: any) {
      console.log(error.message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveEdit = async (updated: UserResponse, userId: string) => {
    try {
      setUpdateId(userId);
      const res = await updateUser({
        variables: {
          id: userId,
          name: updated.name,
          email: updated.email,
          role: updated.role,
          age: Number(updated.age),
        },
        refetchQueries: [
          {
            query: GET_USERS,
            variables: {
              search: debouncedSearch,
              role: filterRole || null,
              sort: filterStatus || "latest",
              page,
              limit: 10,
            },
          },
        ],
        awaitRefetchQueries: true,
      });

      if (res.data?.updateUser.success) {
        setEditUser(null)
        showToast(`✓ User ${res.data?.updateUser.user.name} updated successfully`);
      } else {
        showToast(`✗ ${res.data?.updateUser.message}`);
      }
    } catch (error: any) {
      console.log(error.message);
    } finally {
      setUpdateId(null);
    }
  };

  const filterSelects: Array<[string, string, React.Dispatch<React.SetStateAction<string>>, string[], string]> = [
    ["filterRole", filterRole, setFilterRole, ["", ...ROLES], "All Roles"],
    ["filterStatus", filterStatus, setFilterStatus, ["", "latest", "oldest"], "All"],
  ];

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);

    return () => {
      clearTimeout(handler);
    };
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  if (usersError) return <div className="min-h-screen flex items-center justify-center">Error: {usersError.message}</div>;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Playfair+Display:wght@700;900&family=DM+Sans:wght@300;400;500;600&display=swap');
        body { font-family: 'DM Sans', sans-serif; background: #f5f5f0; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        select { appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E"); background-repeat:no-repeat; background-position: right 12px center; padding-right:32px; }
      `}</style>

      <Toast message={toast.msg} visible={toast.visible} />
      {editUser && (
        <EditModal user={editUser} onClose={() => setEditUser(null)} onSave={handleSaveEdit} updateUserLoading={updateUserLoading} />
      )}

      <div className="min-h-screen" style={{ background: "#f5f5f0", fontFamily: "'DM Sans', sans-serif" }}>
        <div className="max-w-6xl mx-auto px-4 py-10">

          {/* Header */}
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-zinc-400 mb-1" style={{ fontFamily: "'DM Mono', monospace" }}>
                System
              </p>
              <h1 className="text-5xl md:text-6xl font-black leading-none tracking-tight" style={{ fontFamily: "'Playfair Display', serif" }}>
                User<br />Management
              </h1>
            </div>
            <div className="text-right hidden sm:block">
              <p className="text-xs text-zinc-400" style={{ fontFamily: "'DM Mono', monospace" }}>
                {usersData?.users?.total} user{usersData?.users?.total !== 1 ? "s" : ""}
              </p>
              <p className="text-xs text-zinc-300" style={{ fontFamily: "'DM Mono', monospace" }}>
                {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
              </p>
            </div>
          </div>

          <div className="border-t-2 border-black mb-10" />

          <div className="flex flex-col lg:flex-row gap-8">

            {/* ── FORM ── */}
            <div className="lg:w-80 flex-shrink-0">
              <div className="bg-white border-2 border-black p-6 shadow-[5px_5px_0_#000] lg:sticky lg:top-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-1.5 h-8 bg-black" />
                  <h2 className="text-xl font-black" style={{ fontFamily: "'Playfair Display', serif" }}>
                    Add User
                  </h2>
                </div>

                <form onSubmit={handleAdd} className="space-y-4">
                  {/* Name */}
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-zinc-400 mb-1" style={{ fontFamily: "'DM Mono', monospace" }}>
                      Full Name *
                    </label>
                    <input
                      value={form.name}
                      onChange={setField("name")}
                      placeholder="Jane Doe"
                      className={`w-full border-2 px-4 py-2.5 text-sm bg-white outline-none transition-all ${errors.name
                        ? "border-black shadow-[2px_2px_0_#000]"
                        : "border-zinc-200 hover:border-zinc-400 focus:border-black focus:shadow-[3px_3px_0_#000]"
                        }`}
                    />
                    {errors.name && (
                      <p className="text-xs mt-1 text-zinc-500" style={{ fontFamily: "'DM Mono', monospace" }}>
                        ⚠ {errors.name}
                      </p>
                    )}
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-zinc-400 mb-1" style={{ fontFamily: "'DM Mono', monospace" }}>
                      Email *
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={setField("email")}
                      placeholder="jane@example.com"
                      className={`w-full border-2 px-4 py-2.5 text-sm bg-white outline-none transition-all ${errors.email
                        ? "border-black shadow-[2px_2px_0_#000]"
                        : "border-zinc-200 hover:border-zinc-400 focus:border-black focus:shadow-[3px_3px_0_#000]"
                        }`}
                    />
                    {errors.email && (
                      <p className="text-xs mt-1 text-zinc-500" style={{ fontFamily: "'DM Mono', monospace" }}>
                        ⚠ {errors.email}
                      </p>
                    )}
                  </div>

                  {/* Role */}
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-zinc-400 mb-1" style={{ fontFamily: "'DM Mono', monospace" }}>
                      Role
                    </label>
                    <select
                      value={form.role}
                      onChange={setField("role")}
                      className="w-full border-2 border-zinc-200 px-4 py-2.5 text-sm bg-white outline-none hover:border-zinc-400 focus:border-black focus:shadow-[3px_3px_0_#000] transition-all"
                    >
                      {ROLES.map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-widest text-zinc-400 mb-1" style={{ fontFamily: "'DM Mono', monospace" }}>
                      Password *
                    </label>
                    <input
                      value={form.password}
                      onChange={setField("password")}
                      placeholder="Jane Doe"
                      className={`w-full border-2 px-4 py-2.5 text-sm bg-white outline-none transition-all ${errors.password
                        ? "border-black shadow-[2px_2px_0_#000]"
                        : "border-zinc-200 hover:border-zinc-400 focus:border-black focus:shadow-[3px_3px_0_#000]"
                        }`}
                    />
                    {errors.password && (
                      <p className="text-xs mt-1 text-zinc-500" style={{ fontFamily: "'DM Mono', monospace" }}>
                        ⚠ {errors.password}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-widest text-zinc-400 mb-1" style={{ fontFamily: "'DM Mono', monospace" }}>
                      age *
                    </label>
                    <input
                      value={form.age}
                      onChange={setField("age")}
                      placeholder="Jane Doe"
                      className={`w-full border-2 px-4 py-2.5 text-sm bg-white outline-none transition-all ${errors.age
                        ? "border-black shadow-[2px_2px_0_#000]"
                        : "border-zinc-200 hover:border-zinc-400 focus:border-black focus:shadow-[3px_3px_0_#000]"
                        }`}
                    />
                    {errors.age && (
                      <p className="text-xs mt-1 text-zinc-500" style={{ fontFamily: "'DM Mono', monospace" }}>
                        ⚠ {errors.age}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-black text-white py-3 text-xs uppercase tracking-widest border-2 border-black shadow-[3px_3px_0_#555] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#555] active:translate-x-0 active:translate-y-0 active:shadow-none transition-all flex items-center justify-center gap-2 mt-2"
                    style={{ fontFamily: "'DM Mono', monospace" }}
                    disabled={createUserLoading}
                  >
                    {!createUserLoading && (
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    )}
                    {createUserLoading && (
                      <Spinner size={24} color="#fff" />
                    )}
                    {createUserLoading ? "Adding User..." : "Add User"}
                  </button>
                </form>
              </div>
            </div>

            {/* ── USER LIST ── */}
            <div className="flex-1 min-w-0 flex flex-col">
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-2 mb-4">
                <div className="relative flex-1">
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search users…"
                    className="w-full border-2 border-zinc-200 pl-9 pr-4 py-2.5 text-sm bg-white outline-none hover:border-zinc-400 focus:border-black focus:shadow-[2px_2px_0_#000] transition-all"
                  />
                </div>

                {filterSelects.map(([key, val, setter, opts, placeholder]) => (
                  <select
                    key={key}
                    value={val}
                    onChange={(e) => setter(e.target.value)}
                    className="border-2 border-zinc-200 px-3 py-2.5 text-sm bg-white outline-none hover:border-zinc-400 focus:border-black focus:shadow-[2px_2px_0_#000] transition-all"
                    style={{ fontFamily: "'DM Mono', monospace" }}
                  >
                    {opts.map((o) => (
                      <option key={o} value={o}>
                        {o || placeholder}
                      </option>
                    ))}
                  </select>
                ))}
              </div>

              {/* Table header */}
              <div className="flex-1">
                <div
                  className="hidden sm:grid grid-cols-12 bg-black text-white px-4 py-2.5 text-xs uppercase tracking-widest"
                  style={{ fontFamily: "'DM Mono', monospace" }}
                >
                  <div className="col-span-4">Name</div>
                  <div className="col-span-2">Role</div>
                  <div className="col-span-2">Age</div>
                  <div className="col-span-2">Created At</div>
                  <div className="col-span-2 text-right">Actions</div>
                </div>

                {usersLoading && (
                  <div className="flex justify-center py-4">
                    <Spinner size={20} color="#000" />
                  </div>
                )}

                {(usersData?.users?.user?.length ?? 0) > 0 ? (
                  <div>
                    {usersData?.users?.user?.map((user: any, i: number) => (
                      <UserRow
                        key={user._id}
                        user={user}
                        index={i}
                        onEdit={() => setEditUser(user)}
                        onDelete={() => handleDelete(user._id)}
                        deletingId={deletingId}
                        updateId={updateId}
                      />
                    ))}
                  </div>
                ) : (
                  !usersLoading && (usersData?.users?.user?.length ?? 0) === 0 && (
                    <div className="border-2 border-dashed border-zinc-300 py-20 text-center">
                      <p className="text-3xl font-black text-zinc-200" style={{ fontFamily: "'Playfair Display', serif" }}>
                        {usersData?.users?.user?.length === 0 ? "No users yet" : "No results"}
                      </p>
                      <p className="text-xs text-zinc-400 mt-2" style={{ fontFamily: "'DM Mono', monospace" }}>
                        {usersData?.users?.user?.length === 0 ? "Add your first user using the form" : "Try adjusting your filters"}
                      </p>
                    </div>
                  )
                )}
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-end gap-2 mt-6">
                <button
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 border-2 border-black text-xs tracking-widest disabled:opacity-40"
                  style={{ fontFamily: "'DM Mono', monospace" }}
                >
                  Prev
                </button>

                {start > 1 && (
                  <>
                    <button
                      onClick={() => setPage(1)}
                      className="px-3 py-1.5 border-2 border-black text-xs"
                    >
                      1
                    </button>
                    {start > 2 && <span className="px-2 text-xs">...</span>}
                  </>
                )}

                {pages.map((p) => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`px-3 py-1.5 border-2 text-xs transition-all ${p === page
                      ? "bg-black text-white border-black shadow-[2px_2px_0_#000]"
                      : "border-zinc-300 hover:border-black"
                      }`}
                    style={{ fontFamily: "'DM Mono', monospace" }}
                  >
                    {p}
                  </button>
                ))}

                {end < totalPages && (
                  <>
                    {end < totalPages - 1 && <span className="px-2 text-xs">...</span>}
                    <button
                      onClick={() => setPage(totalPages)}
                      className="px-3 py-1.5 border-2 border-black text-xs"
                    >
                      {totalPages}
                    </button>
                  </>
                )}

                {/* Next */}
                <button
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 border-2 border-black text-xs tracking-widest disabled:opacity-40"
                  style={{ fontFamily: "'DM Mono', monospace" }}
                >
                  Next
                </button>
              </div>

              {/* Count footer */}
              {(usersData?.users?.user?.length ?? 0) > 0 && (
                <p className="text-xs text-zinc-400 mt-3 text-right" style={{ fontFamily: "'DM Mono', monospace" }}>
                  Showing {usersData?.users?.user?.length} of {usersData?.users?.total} users
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}