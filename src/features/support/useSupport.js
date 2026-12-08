import { supportApi } from "../../api/index.js";
import { supportStatusLabels } from "../../constants/labels.js";
import { useResource } from "../../hooks/useResource.js";
import { replaceById } from "../../utils/collections.js";
import { supportTicketNumber } from "../../utils/format.js";

const noTickets = [];

export function useSupport(notify) {
  const tickets = useResource(supportApi.list, { initial: noTickets });
  const { setData } = tickets;

  async function create(input) {
    const ticket = await supportApi.create(input);
    setData((current) => [ticket, ...current]);
    notify(`${supportTicketNumber(ticket.id)} created`);
    return ticket;
  }

  async function setStatus(ticketId, status) {
    const ticket = await supportApi.setStatus(ticketId, status);
    setData((current) => replaceById(current, ticket));
    notify(`${supportTicketNumber(ticket.id)} marked ${supportStatusLabels[ticket.status].toLowerCase()}`);
    return ticket;
  }

  async function reply(ticketId, message) {
    const ticket = await supportApi.reply(ticketId, message);
    setData((current) => replaceById(current, ticket));
    notify(`Reply sent to ${supportTicketNumber(ticket.id)}`);
    return ticket;
  }

  return { ...tickets, create, setStatus, reply };
}
