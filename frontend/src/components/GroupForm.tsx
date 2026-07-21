import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Group } from "../types";

const groupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  description: z.string().min(4, "Description must be at least 4 characters"),
});

type GroupFormValues = z.infer<typeof groupSchema>;

type GroupFormProps = {
  currentUser: string;
  onSubmit: (group: Group) => void;
  onCancel: () => void;
};

export function GroupForm({ currentUser, onSubmit, onCancel }: GroupFormProps) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<GroupFormValues>({
    defaultValues: {
      name: "",
      description: "",
    },
  });

  function submit(values: GroupFormValues) {
    const parsed = groupSchema.safeParse(values);
    if (!parsed.success) return;

    onSubmit({
      id: crypto.randomUUID(),
      name: parsed.data.name,
      description: parsed.data.description,
      members: [currentUser],
      memberIds: [],
      memberNames: {},
      color: "indigo",
      createdBy: currentUser,
    });
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit(submit)}>
      <label>
        Group name *
        <input {...register("name", { required: true })} placeholder="Roommates, trip, lunch club" />
        {errors.name && <span className="form-error">{errors.name.message}</span>}
      </label>
      <label>
        Description *
        <input {...register("description", { required: true })} placeholder="What this group tracks" />
        {errors.description && <span className="form-error">{errors.description.message}</span>}
      </label>
      <div className="split-preview">
        You will be added as the group admin. After creating the group, use the <strong>Invite</strong> button to add members by email.
      </div>
      <div className="form-actions">
        <button className="ghost-form-button" type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="primary-button" type="submit" disabled={isSubmitting}>
          Create group
        </button>
      </div>
    </form>
  );
}
