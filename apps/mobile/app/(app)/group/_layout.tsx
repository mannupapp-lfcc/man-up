import { Stack } from "expo-router";
import { useAuth } from "@/lib/auth";
import { GroupProvider, useGroup } from "@/lib/group";
import { stackScreenOptions } from "@/lib/navigation";

export default function GroupLayout() {
  return (
    <GroupProvider>
      <GroupStack />
    </GroupProvider>
  );
}

function GroupStack() {
  const { state } = useGroup();
  const { state: auth } = useAuth();
  const group = state.status === "ready" ? state.group : null;
  // Ministry-wide, so by role rather than by leading this group: the same rule as
  // fn_is_leader (co_leader, leader, or admin), which the database enforces.
  const leadsInMinistry = auth.status === "ready" && auth.membership.role !== "member";

  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: "My Group" }} />
      {/* Every man in the ministry, placed in a group or not. */}
      <Stack.Screen name="ministry-chat" options={{ title: "Ministry chat" }} />
      <Stack.Protected guard={leadsInMinistry}>
        <Stack.Screen name="leaders-chat" options={{ title: "Leaders chat" }} />
      </Stack.Protected>

      {/* Group sections: only once he is placed in a group. */}
      <Stack.Protected guard={!!group}>
        <Stack.Screen name="chat" options={{ title: "Chat" }} />
        <Stack.Screen name="meetings" options={{ title: "Meetings" }} />
        <Stack.Screen name="questions" options={{ title: "Questions" }} />
        <Stack.Screen name="roster" options={{ title: "Roster" }} />
        <Stack.Screen name="checkin" options={{ title: "Weekly check-in" }} />
      </Stack.Protected>

      {/* Leader tools: only for the leader or co-leader of this group. The database
          enforces the same rule (fn_leads_group); this keeps the screens out of reach. */}
      <Stack.Protected guard={!!group?.iLead}>
        <Stack.Screen name="(leaders)/attendance/[meetingId]" options={{ title: "Mark attendance" }} />
        <Stack.Screen name="(leaders)/dashboard" options={{ title: "Leader dashboard" }} />
        <Stack.Screen name="(leaders)/questions-edit" options={{ title: "Weekly questions" }} />
      </Stack.Protected>
    </Stack>
  );
}
