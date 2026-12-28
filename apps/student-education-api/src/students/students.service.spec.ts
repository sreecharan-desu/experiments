import { NotFoundException } from '@nestjs/common';
import { StudentsService } from './students.service';

describe('StudentsService', () => {
  const row = {
    id: 's1',
    email: 'a@example.test',
    fullName: 'Test Student',
    avatarUrl: null,
    classLevel: 8,
    board: 'AP',
    medium: 'English',
    academicYear: '2026-2027',
    isActive: true,
  };
  const make = (found: unknown) => {
    const prisma: any = { student: { findUnique: jest.fn().mockResolvedValue(found) } };
    return new StudentsService(prisma);
  };

  it('strips isActive from the returned profile', async () => {
    const profile = await make(row).findById('s1');
    expect(profile).not.toHaveProperty('isActive');
    expect(profile?.id).toBe('s1');
  });

  it('returns null for inactive or missing students', async () => {
    expect(await make({ ...row, isActive: false }).findById('s1')).toBeNull();
    expect(await make(null).findById('s1')).toBeNull();
  });

  it('getProfile throws NotFound for unknown students', async () => {
    await expect(make(null).getProfile('nope')).rejects.toThrow(NotFoundException);
  });
});
