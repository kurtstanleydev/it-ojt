"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PracticumFieldsProps {
  schoolName: string;
  programSection: string;
  studentId: string;
  adviserName: string;
  embedded?: boolean;
  onChange: (
    field: "schoolName" | "programSection" | "studentId" | "adviserName",
    value: string,
  ) => void;
}

export function PracticumFields({
  schoolName,
  programSection,
  studentId,
  adviserName,
  embedded = false,
  onChange,
}: PracticumFieldsProps) {
  const fields = (
    <>
      <div className="min-w-0 space-y-1.5">
        <Label htmlFor="settings-school">School / University</Label>
        <Input
          id="settings-school"
          name="schoolName"
          type="text"
          maxLength={120}
          value={schoolName}
          placeholder="e.g. National College of Science & Technology"
          onChange={(e) => onChange("schoolName", e.target.value)}
        />
      </div>

      <div className="min-w-0 space-y-1.5">
        <Label htmlFor="settings-program">Program &amp; Section</Label>
        <Input
          id="settings-program"
          name="programSection"
          type="text"
          maxLength={80}
          value={programSection}
          placeholder="e.g. BSIT 4A"
          onChange={(e) => onChange("programSection", e.target.value)}
        />
      </div>

      <div className="min-w-0 space-y-1.5">
        <Label htmlFor="settings-student-id">Student ID</Label>
        <Input
          id="settings-student-id"
          name="studentId"
          type="text"
          maxLength={40}
          value={studentId}
          placeholder="Optional school ID number"
          onChange={(e) => onChange("studentId", e.target.value)}
          className="font-mono tabular-nums"
        />
      </div>

      <div className="min-w-0 space-y-1.5">
        <Label htmlFor="settings-adviser">OJT Adviser</Label>
        <Input
          id="settings-adviser"
          name="adviserName"
          type="text"
          maxLength={100}
          value={adviserName}
          placeholder="School practicum coordinator / adviser"
          onChange={(e) => onChange("adviserName", e.target.value)}
        />
      </div>
    </>
  );

  if (embedded) return fields;

  return (
    <div className="grid grid-cols-1 gap-4 border-t border-border/75 pt-4 sm:col-span-2 sm:grid-cols-2">
      {fields}
    </div>
  );
}
