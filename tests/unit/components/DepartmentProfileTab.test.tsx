import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { UseMutationResult } from '@tanstack/react-query';
import { ProfileTab } from '@/app/(portal)/department/profile/_components/ProfileTab';
import type { Profile } from '@/app/(portal)/department/profile/_components/constants';

function ProfileTabHarness({
  initialProfile,
  onSave,
}: {
  initialProfile: Profile;
  onSave: (payload: { name: string; specialty: string | null }) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(initialProfile.name);
  const [editSpecialty, setEditSpecialty] = useState(initialProfile.specialty || '');

  const mutation = {
    isPending: false,
  } as unknown as UseMutationResult<
    Profile,
    Error,
    { name: string; specialty: string | null },
    unknown
  >;

  return (
    <ProfileTab
      profile={initialProfile}
      isEditing={isEditing}
      editName={editName}
      editSpecialty={editSpecialty}
      updateProfileMutation={mutation}
      setEditName={setEditName}
      setEditSpecialty={setEditSpecialty}
      setIsEditing={setIsEditing}
      handleSaveProfile={(e) => {
        e.preventDefault();
        onSave({
          name: editName.trim(),
          specialty: editSpecialty.trim() || null,
        });
      }}
    />
  );
}

describe('Department ProfileTab specialty editing', () => {
  it('renders current trade specialty and allows technicians to edit or clear it', () => {
    const onSave = vi.fn();
    const profile: Profile = {
      id: 'staff-1',
      name: 'Alex Tech',
      email: 'alex@campus.edu',
      departmentId: 'dept-1',
      department: { name: 'Electrical' },
      isManager: false,
      availability: 'AVAILABLE',
      specialty: 'HVAC & Chillers',
    };

    render(<ProfileTabHarness initialProfile={profile} onSave={onSave} />);

    expect(screen.getAllByText('HVAC & Chillers').length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: /Edit Profile/i }));

    const specialtyInput = screen.getByLabelText(/Trade Specialty/i) as HTMLInputElement;
    expect(specialtyInput.value).toBe('HVAC & Chillers');

    fireEvent.change(specialtyInput, { target: { value: 'Solar Inverters' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    expect(onSave).toHaveBeenCalledWith({
      name: 'Alex Tech',
      specialty: 'Solar Inverters',
    });

    fireEvent.change(specialtyInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    expect(onSave).toHaveBeenLastCalledWith({
      name: 'Alex Tech',
      specialty: null,
    });
  });
});
