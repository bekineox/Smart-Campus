import { Loader2, Edit2, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback/empty-state';
import { LoadingState } from '@/components/ui/feedback/loading-state';
import { User, Department } from '../types/users';

interface UsersTableProps {
  isLoading: boolean;
  users: User[];
  departments: Department[];
  editingUserId: string | null;
  editRole: User['role'];
  setEditRole: (role: User['role']) => void;
  editDeptId: string;
  setEditDeptId: (id: string) => void;
  editIsManager: boolean;
  setEditIsManager: (isManager: boolean) => void;
  isUpdating: boolean;
  updatingVariables: { userId: string; role: string; departmentId: string | null; isManager: boolean } | undefined;
  startEditing: (user: User) => void;
  handleSave: (userId: string) => void;
  cancelEditing: () => void;
}

export function UsersTable({
  isLoading,
  users,
  departments,
  editingUserId,
  editRole,
  setEditRole,
  editDeptId,
  setEditDeptId,
  editIsManager,
  setEditIsManager,
  isUpdating,
  updatingVariables,
  startEditing,
  handleSave,
  cancelEditing,
}: UsersTableProps) {
  if (isLoading) {
    return (
      <div className="p-6">
        <LoadingState message="Loading platform users..." />
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="p-6">
        <EmptyState
          icon={ShieldAlert}
          title="No users found"
          description="No users are currently registered on the platform."
        />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm min-w-[700px]">
        <thead className="bg-secondary/30">
          <tr className="border-b border-border">
            <th className="px-4 py-3 font-semibold text-foreground text-[12px] uppercase tracking-wider">Name</th>
            <th className="px-4 py-3 font-semibold text-foreground text-[12px] uppercase tracking-wider">Email</th>
            <th className="px-4 py-3 font-semibold text-foreground text-[12px] uppercase tracking-wider">Role</th>
            <th className="px-4 py-3 font-semibold text-foreground text-[12px] uppercase tracking-wider">Department</th>
            <th className="px-4 py-3 font-semibold text-foreground text-[12px] uppercase tracking-wider text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/50">
          {users.map((user) => {
            const isEditing = editingUserId === user.id;
            const isPending = isUpdating && updatingVariables?.userId === user.id;

            return (
              <tr key={user.id} className="hover:bg-secondary/10 transition-colors">
                <td className="p-4 font-semibold text-foreground">{user.name}</td>
                <td className="p-4 text-muted-foreground">{user.email}</td>
                <td className="p-4">
                  {isEditing ? (
                    <select
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as User['role'])}
                      className="h-8 rounded-lg border border-input bg-card px-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-ring"
                    >
                      <option value="STUDENT">Student</option>
                      <option value="STAFF">Staff</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  ) : (
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold tracking-wide ${
                      user.role === 'ADMIN'
                        ? 'bg-red-500/10 text-red-600 border border-red-500/20'
                        : user.role === 'STAFF'
                          ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                          : 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                    }`}>
                      {user.role}
                    </span>
                  )}
                </td>
                <td className="p-4">
                  {isEditing ? (
                    <div className="flex flex-col gap-2">
                      <select
                        value={editDeptId}
                        disabled={editRole !== 'STAFF'}
                        onChange={(e) => setEditDeptId(e.target.value)}
                        className="h-8 rounded-lg border border-input bg-card px-2 text-[12px] focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                      >
                        <option value="">-- No Department --</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                      {editRole === 'STAFF' && (
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground mt-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editIsManager}
                            onChange={(e) => setEditIsManager(e.target.checked)}
                            className="rounded border-input text-primary focus:ring-ring"
                          />
                          <span>Department Manager</span>
                        </label>
                      )}
                    </div>
                  ) : (
                    <span className="text-muted-foreground font-medium">
                      {user.department?.name || '-'}
                      {user.role === 'STAFF' && user.isManager && (
                        <span className="ml-1 text-[11px] font-bold text-amber-600 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                          Manager
                        </span>
                      )}
                    </span>
                  )}
                </td>
                <td className="p-4 text-right">
                  {isEditing ? (
                    <div className="flex gap-2 justify-end">
                      <Button
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleSave(user.id)}
                        className="h-8 font-semibold text-[11px] px-3 bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={cancelEditing}
                        className="h-8 text-[11px] px-3"
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startEditing(user)}
                      className="h-8 text-[11px] font-semibold flex items-center gap-1 ml-auto"
                    >
                      <Edit2 className="w-3 h-3" /> Edit
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
