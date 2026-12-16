import { queryOptions } from "@tanstack/react-query";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { parseSavedEvaluation } from "@/lib/ai-score";
import { scoreboardRankings } from "@/lib/medals";

export type Role = "teacher" | "student";

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async () => {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    // A network hiccup is not a sign-out: throw so the cached account is kept
    // instead of being replaced by null (which blanked every signed-in screen).
    if (!user && userError && isAuthRetryableFetchError(userError)) throw userError;
    if (!user) return null;
    const [profileRes, rolesRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
    ]);
    fail(profileRes.error);
    fail(rolesRes.error);
    const role: Role = rolesRes.data?.some((r) => r.role === "teacher") ? "teacher" : "student";
    return {
      id: user.id,
      email: user.email ?? "",
      name: profileRes.data?.name ?? user.email ?? "",
      whatsapp: profileRes.data?.whatsapp ?? "",
      avatar: profileRes.data?.avatar ?? null,
      role,
      isMonitor: rolesRes.data?.some((r) => r.role === "monitor") ?? false,
    };
  },
  staleTime: 60_000,
});

/* ---------------- Teacher ---------------- */

export const teacherClassesQuery = queryOptions({
  queryKey: ["teacher", "classes"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("classes")
      .select("*, groups!groups_class_id_fkey(id, group_members(id))")
      .order("created_at", { ascending: false });
    fail(error);
    return data ?? [];
  },
});

export const classDetailQuery = (classId: string) =>
  queryOptions({
    queryKey: ["class", classId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("classes")
        .select(
          `*,
          schedules(*),
          groups!groups_class_id_fkey(
            id, group_name, created_at,
            group_members(id, student_id, whatsapp, profiles(name)),
            projects(id, current_phase, updated_at, area_code, code_number, external_fairs_interest, external_fairs, phase_submissions(phase_number, submitted_at), banner_reviews(resubmit_due_at, resubmitted_at), written_reviews(phase_number, resubmit_due_at, resubmitted_at)),
            grades(trimester, score)
          )`,
        )
        .eq("id", classId)
        .maybeSingle();
      fail(error);
      return data;
    },
  });

export const groupDetailQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["group", groupId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("groups")
        .select(
          `*,
          classes!groups_class_id_fkey(id, name, class_code, code_label, late_penalty_per_day, banner_template_url, banner_size, banner_sections, banner_instructions, ethics_form_template_url, diary_video_url, references_video_url, highlighted_article_url, diary_review_start, diary_review_end, schedules(*)),
          group_members(id, student_id, whatsapp, profiles(name, email, avatar)),
          projects(*, phase_submissions(*), project_contributions(*), banner_reviews(*), written_reviews(*), banner_print_approvals(approved_at, file_path), banner_post_its(*)),
          grades(*)`,
        )
        .eq("id", groupId)
        .maybeSingle();
      fail(error);
      return data;
    },
  });

export const groupResponsibilitiesQuery = (groupId: string) => queryOptions({
  queryKey: ["group", groupId, "responsibilities"],
  queryFn: async () => {
    const { data, error } = await supabase.from("group_responsibilities").select("*").eq("group_id", groupId).maybeSingle();
    fail(error);
    return data;
  },
});

export const peerEvaluationsForGroupQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["peer", "group", groupId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("peer_evaluations")
        .select("*")
        .eq("group_id", groupId)
        .order("trimester");
      fail(error);
      return data ?? [];
    },
  });

/* ---------------- Student ---------------- */

export const myGroupsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["student", "groups", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("group_members")
        .select(
          `id, group_id,
          groups(id, group_name,
            classes!groups_class_id_fkey(id, name, class_code, code_label, fair_at, fair_name),
            group_members(id),
            projects(id, current_phase, updated_at, area_code, code_number)
          )`,
        )
        .eq("student_id", userId)
        .order("joined_at", { ascending: false });
      fail(error);
      return data ?? [];
    },
  });

export const myPeerEvaluationsQuery = (groupId: string, userId: string) =>
  queryOptions({
    queryKey: ["peer", "mine", groupId, userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("peer_evaluations")
        .select("*")
        .eq("group_id", groupId)
        .eq("evaluator_student_id", userId);
      fail(error);
      return data ?? [];
    },
  });

/* ---------------- AI evaluations ---------------- */

export const aiEvaluationsForGroupQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["ai", "group", groupId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_evaluations")
        .select(
          "id, phase_number, requested_by, created_at, overall, criteria, summary, tips, evaluated_text",
        )
        .eq("group_id", groupId)
        .order("created_at", { ascending: false });
      fail(error);
      return (data ?? []).map(parseSavedEvaluation);
    },
  });

/** Student view: AI suggestions only — scores are never sent to students. */
export const aiSuggestionsForGroupQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["ai", "group", groupId, "suggestions"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("group_ai_suggestions", { _group_id: groupId });
      fail(error);
      return (data ?? []).map((r) => parseSavedEvaluation({ ...r, overall: 0, evaluated_text: "" }));
    },
  });

/* ---------------- Diário de Bordo ---------------- */

export const diarySubmissionsQuery = (groupId: string) => queryOptions({
  queryKey: ["diary", "submissions", groupId],
  queryFn: async () => {
    const { data, error } = await supabase.from("diary_submissions").select("*").eq("group_id", groupId).order("submitted_at", { ascending: false });
    fail(error);
    return data ?? [];
  },
});

/** Every entry of the group's diary, oldest first (members and the class teacher). */
export const diaryEntriesQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["diary", "entries", groupId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("diary_entries")
        .select("id, student_id, entry_date, kind, content, created_at, photo_path, audio_path")
        .eq("group_id", groupId)
        .order("entry_date", { ascending: true })
        .order("created_at", { ascending: true });
      fail(error);
      return data ?? [];
    },
  });

/** Diary grades of the group: the teacher sees everyone's, a student only their own. */
export const diaryGradesQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["diary", "grades", groupId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("diary_grades")
        .select("id, student_id, score, feedback, updated_at")
        .eq("group_id", groupId);
      fail(error);
      return data ?? [];
    },
  });

/* ---------------- Banner corrector ---------------- */

/** Teacher: every AI diagnosis of the group's banner, with the suggested grade. */
export const bannerDiagnosesQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["banner", "diagnoses", groupId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banner_diagnoses")
        .select("id, version, file_path, file_name, total, axes, feedback, critical, created_at")
        .eq("group_id", groupId)
        .order("created_at", { ascending: false });
      fail(error);
      return data ?? [];
    },
  });

/** Student: the written guidance of each diagnosis, never the scores. */
export const bannerGuidanceQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["banner", "guidance", groupId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("group_banner_diagnoses", { _group_id: groupId });
      fail(error);
      return data ?? [];
    },
  });

/* ---------------- Teacher: per-student review ---------------- */

async function fetchStudentReview(studentId: string) {
  const [profileRes, membershipsRes, peersRes] = await Promise.all([
    supabase.from("profiles").select("id, name, email, whatsapp").eq("id", studentId).maybeSingle(),
    supabase
      .from("group_members")
      .select(
        `id, whatsapp, joined_at,
            groups(id, group_name,
              classes!groups_class_id_fkey(id, name, late_penalty_per_day, schedules(phase_number, due_date)),
              group_members(student_id),
              projects(id, current_phase, phase_submissions(phase_number, submitted_at), project_contributions(student_id, char_count_added), banner_reviews(resubmit_due_at, resubmitted_at), written_reviews(phase_number, resubmit_due_at, resubmitted_at)),
              grades(trimester, score, feedback, is_reference_ten, created_at),
              student_grade_adjustments(id, student_id, bimester, points, note),
              diary_grades(student_id, score, feedback)
            )`,
      )
      .eq("student_id", studentId)
      .order("joined_at", { ascending: false }),
    supabase
      .from("peer_evaluations")
      .select("group_id, trimester, score")
      .eq("evaluated_student_id", studentId),
  ]);
  fail(profileRes.error);
  fail(membershipsRes.error);
  fail(peersRes.error);
  const groupIds = (membershipsRes.data ?? [])
    .map((m) => m.groups?.id)
    .filter((x): x is string => !!x);
  let ai: (ReturnType<typeof parseSavedEvaluation> & { groupId: string })[] = [];
  if (groupIds.length) {
    const aiRes = await supabase
      .from("ai_evaluations")
      .select(
        "id, group_id, phase_number, requested_by, created_at, overall, criteria, summary, tips, evaluated_text",
      )
      .in("group_id", groupIds);
    fail(aiRes.error);
    ai = (aiRes.data ?? []).map((r) => ({ ...parseSavedEvaluation(r), groupId: r.group_id }));
  }
  return {
    profile: profileRes.data,
    memberships: membershipsRes.data ?? [],
    peers: peersRes.data ?? [],
    aiEvaluations: ai,
  };
}

export type StudentReview = Awaited<ReturnType<typeof fetchStudentReview>>;

export const studentReviewQuery = (studentId: string) =>
  queryOptions({
    queryKey: ["teacher", "student", studentId],
    queryFn: () => fetchStudentReview(studentId),
  });

/* ---------------- Medals (deadline podium per class) ---------------- */

/** Deadlines and every group's delivery times for one class (teacher or students of the class). */
export const medalScoreboardQuery = (classId?: string) => queryOptions({
  queryKey: ["medals", classId ?? "teacher", "scoreboard"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("medal_scoreboard", classId ? { _class_id: classId } : {});
    fail(error);
    return data ?? [];
  },
  refetchInterval: 60_000,
});

export const classMedalsQuery = (classId: string) =>
  queryOptions({
    queryKey: ["medals", classId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("medal_scoreboard", { _class_id: classId });
      fail(error);
      return { rows: data ?? [], medals: scoreboardRankings(data ?? []).medals };
    },
    refetchInterval: 60_000,
  });

/* ---------------- Teacher: invites for other teachers ---------------- */

export const teacherInvitesQuery = queryOptions({
  queryKey: ["teacher", "invites"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("teacher_invites")
      .select("id, code, used_by_name, used_at, created_at")
      .order("created_at", { ascending: false });
    fail(error);
    return data ?? [];
  },
});

/* ---------------- Teacher: all students across classes ---------------- */

export const teacherRosterQuery = queryOptions({
  queryKey: ["teacher", "roster"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("classes")
      .select(
        `id, name, late_penalty_per_day, medal_pool,
        schedules(phase_number, due_date),
        groups!groups_class_id_fkey(
          id, group_name,
          group_members(student_id, profiles(name, email)),
          projects(current_phase, phase_submissions(phase_number, submitted_at), banner_reviews(resubmit_due_at, resubmitted_at), written_reviews(phase_number, resubmit_due_at, resubmitted_at))
        )`,
      )
      .order("created_at", { ascending: false });
    fail(error);
    return data ?? [];
  },
});

export const teacherExternalFairsQuery = queryOptions({
  queryKey: ["teacher", "external-fairs"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("classes")
      .select(
        `id, name, code_label, ethics_form_template_url,
        groups!groups_class_id_fkey(
          id, group_name,
          group_members(profiles(name)),
          projects(title, theme, area_code, code_number, current_phase, external_fairs_interest, external_fairs, ethics_human_research, ethics_collection, ethics_form_url)
        )`,
      )
      .order("created_at", { ascending: false });
    fail(error);
    return data ?? [];
  },
});

export const teacherIndicatorsQuery = queryOptions({
  queryKey: ["teacher", "indicators"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("classes")
      .select(
        `id, name, ethics_form_template_url, fair_name,
        groups!groups_class_id_fkey(
          id, group_name,
          group_members(id),
          peer_evaluations(score),
          projects(area_code, current_phase, external_fairs_interest, external_fairs, ethics_human_research, ethics_collection, ethics_form_url)
        )`,
      )
      .order("created_at", { ascending: false });
    fail(error);
    return data ?? [];
  },
});

/** Last diary entry date of a group (null when empty). */
export const lastDiaryDateQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["diary", "last", groupId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("diary_entries")
        .select("entry_date")
        .eq("group_id", groupId)
        .order("entry_date", { ascending: false })
        .limit(1);
      fail(error);
      return data?.[0]?.entry_date ?? null;
    },
  });

/* ---------------- Teacher: bimestre grades across classes ---------------- */

export const teacherBimesterQuery = queryOptions({
  queryKey: ["teacher", "bimester"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("classes")
      .select(
        `id, name, late_penalty_per_day,
        schedules(phase_number, due_date),
        groups!groups_class_id_fkey(
          id, group_name,
          group_members(profiles(name)),
          projects(current_phase, phase_submissions(phase_number, submitted_at), banner_reviews(resubmit_due_at, resubmitted_at), written_reviews(phase_number, resubmit_due_at, resubmitted_at)),
          grades(trimester, score, feedback, is_reference_ten)
        )`,
      )
      .order("created_at", { ascending: false });
    fail(error);
    return data ?? [];
  },
});

/* ---------------- Teacher: grades and feedback export ---------------- */

export const teacherExportQuery = queryOptions({
  queryKey: ["teacher", "export"],
  queryFn: async () => {
    const [classes, ai, peers] = await Promise.all([
      supabase
        .from("classes")
        .select(
          `id, name, code_label, late_penalty_per_day,
          schedules(phase_number, due_date),
          groups!groups_class_id_fkey(
            id, group_name,
            group_members(student_id, profiles(name)),
            projects(current_phase, area_code, code_number, phase_submissions(phase_number, submitted_at), banner_reviews(resubmit_due_at, resubmitted_at), written_reviews(phase_number, resubmit_due_at, resubmitted_at)),
            grades(trimester, score, feedback, is_reference_ten, created_at),
            student_grade_adjustments(student_id, bimester, points, note),
            diary_grades(student_id, score)
          )`,
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("ai_evaluations")
        .select("id, group_id, phase_number, requested_by, created_at, overall, criteria, summary, tips, evaluated_text"),
      supabase
        .from("peer_evaluations")
        .select("group_id, trimester, evaluator_student_id, evaluated_student_id, score, feedback, created_at"),
    ]);
    fail(classes.error);
    fail(ai.error);
    fail(peers.error);
    return { classes: classes.data ?? [], ai: ai.data ?? [], peers: peers.data ?? [] };
  },
});

/* ---------------- Teacher: each group's banner ---------------- */

export const classBannersQuery = (classId: string) =>
  queryOptions({
    queryKey: ["teacher", "banners", classId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("groups")
        .select(
          `id, group_name, classes!groups_class_id_fkey(late_penalty_per_day, schedules(phase_number, due_date)), grades(trimester, score),
          projects(
            id, area_code, code_number, banner_canva_url, banner_file_path, banner_file_name,
            phase_submissions(phase_number, submitted_at),
            project_contributions(section_name, edited_at, profiles(name)),
            banner_drive_files(drive_file_id, synced_at),
            banner_reviews(id, round, resubmit_due_at, resubmitted_at),
            banner_print_approvals(approved_at, file_path),
            banner_diagnoses(id, version, file_path, total, critical, feedback, created_at)
          )`,
        )
        .eq("class_id", classId)
        .order("created_at", { ascending: true });
      fail(error);
      return data ?? [];
    },
  });

/** Teacher's classes with groups and current project numbers, for the numbering screen. */
export const teacherNumberingQuery = queryOptions({
  queryKey: ["teacher", "numbering"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("classes")
      .select(
        `id, name, code_label, code_order, code_area_order, created_at,
        groups!groups_class_id_fkey(id, group_name, created_at, group_members(profiles(name)), projects(id, area_code, code_number))`,
      )
      .order("created_at");
    fail(error);
    return data ?? [];
  },
});

/* ---------------- Teacher: WhatsApp reminders ---------------- */

export const whatsappRemindersQuery = queryOptions({
  queryKey: ["teacher", "whatsapp"],
  queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id ?? "";
    const [settings, messages, classes] = await Promise.all([
      supabase.from("whatsapp_settings").select("auto_enabled, interval_days, last_auto_run_at").eq("teacher_id", uid).maybeSingle(),
      supabase
        .from("whatsapp_messages")
        .select("id, student_name, phone, phase_number, days_left, due_date, trigger, kind, body, status, error, created_at, delivered_at, read_at")
        .order("created_at", { ascending: false })
        .limit(60),
      supabase.from("classes").select("id, name, schedules(phase_number, due_date)").eq("teacher_id", uid).order("name"),
    ]);
    fail(settings.error);
    fail(messages.error);
    fail(classes.error);
    return {
      teacherId: uid,
      settings: settings.data ?? { auto_enabled: false, interval_days: 3, last_auto_run_at: null },
      messages: messages.data ?? [],
      classes: classes.data ?? [],
    };
  },
});

/** Teacher: AI comparison of each feedback round (V1 × V2). */
export const bannerComparisonsQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["banner", "comparisons", groupId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banner_comparisons")
        .select("*")
        .eq("group_id", groupId);
      fail(error);
      return data ?? [];
    },
  });

/** Student: light poll so a feedback round the teacher just sent shows up without reloading. */
export const bannerRoundsQuery = (projectId: string) =>
  queryOptions({
    queryKey: ["banner", "rounds", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banner_reviews")
        .select("id, resubmitted_at, updated_at")
        .eq("project_id", projectId);
      fail(error);
      return (data ?? []).map((r) => `${r.id}:${r.resubmitted_at ?? ""}:${r.updated_at}`).sort().join("|");
    },
    refetchInterval: 20_000,
  });

/** Teacher: AI comparison and improvement grade of each written-stage feedback round. */
export const writtenComparisonsQuery = (groupId: string) =>
  queryOptions({
    queryKey: ["written", "comparisons", groupId],
    queryFn: async () => {
      const { data, error } = await supabase.from("written_comparisons").select("*").eq("group_id", groupId);
      fail(error);
      return data ?? [];
    },
  });

/** Student: light poll so written-stage feedback the teacher just sent shows up without reloading. */
export const writtenRoundsQuery = (projectId: string) =>
  queryOptions({
    queryKey: ["written", "rounds", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("written_reviews")
        .select("id, resubmitted_at, updated_at")
        .eq("project_id", projectId);
      fail(error);
      return (data ?? []).map((r) => `${r.id}:${r.resubmitted_at ?? ""}:${r.updated_at}`).sort().join("|");
    },
    refetchInterval: 20_000,
  });
