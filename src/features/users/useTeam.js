import { usersApi } from "../../api/index.js";
import { useResource } from "../../hooks/useResource.js";
import { replaceById } from "../../utils/collections.js";

const noUsers = [];

/** @param onSaved lets the app update the signed-in user if they edited themselves */
export function useTeam({ notify, confirm, onSaved }) {
  const team = useResource(usersApi.list, { initial: noUsers });
  const { setData } = team;

  async function save(input, userId) {
    const saved = userId ? await usersApi.update(userId, input) : await usersApi.create(input);
    setData((current) => (userId ? replaceById(current, saved) : [saved, ...current]));
    onSaved(saved);
    notify(userId ? "Team member updated" : "Team member added");
  }

  async function remove(user) {
    const accepted = await confirm({
      title: `Remove ${user.fullName}?`,
      message: "Their account and access will be deleted. This cannot be undone.",
      confirmLabel: "Remove member",
    });
    if (!accepted) return;
    try {
      await usersApi.remove(user.id);
      setData((current) => current.filter((item) => item.id !== user.id));
      notify(`${user.fullName} removed`);
    } catch (error) {
      notify(`Could not remove team member: ${error.message}`, "error");
    }
  }

  async function toggleStatus(user) {
    const status = user.status === "DISABLED" ? "ACTIVE" : "DISABLED";
    if (status === "DISABLED") {
      const accepted = await confirm({
        title: `Disable ${user.fullName}?`,
        message: "They will be signed out and unable to sign in until enabled again.",
        confirmLabel: "Disable account",
      });
      if (!accepted) return;
    }
    try {
      const updated = await usersApi.update(user.id, { ...user, status });
      setData((current) => replaceById(current, updated));
      notify(`${user.fullName} ${status === "ACTIVE" ? "enabled" : "disabled"}`);
    } catch (error) {
      notify(`Could not update team member: ${error.message}`, "error");
    }
  }

  return { ...team, save, remove, toggleStatus };
}
