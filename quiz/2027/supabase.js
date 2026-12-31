/**
 * Supabase Backend Adapter for NYE 2027 Music Quiz
 * - Uses your public Project URL + Publishable Key (safe for static GitHub Pages).
 * - Security is enforced in Supabase via Row Level Security & token-verified RPCs.
 * - Private audio clips live in the `quiz-audio` bucket and are only accessible
 *   when signed in as the Host.
 */

window.SUPABASE_CONFIG = {
  url: "https://iiruajufgrimdlprkoxe.supabase.co",
  publishableKey: "sb_publishable_Xd2RdU-5hGbu4xbYTIyD1Q_unl2qInU",
  quizId: "nye2027",
  audioBucket: "quiz-audio"
};

(function () {
  const cfg = window.SUPABASE_CONFIG;
  const sb = window.supabase
    ? window.supabase.createClient(cfg.url, cfg.publishableKey)
    : null;

  const backend = {
    client: sb,
    ready: Boolean(sb),
    signedUrlCache: new Map(),

    async getSession() {
      if (!sb) return null;
      const { data } = await sb.auth.getSession();
      return data.session;
    },

    async signInHost(email, password) {
      if (!sb) throw new Error("Supabase SDK not loaded");
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data.session;
    },

    async signOutHost() {
      if (!sb) return;
      await sb.auth.signOut();
      this.signedUrlCache.clear();
    },

    async fetchAllState() {
      if (!sb) throw new Error("Supabase SDK not loaded");

      const [stateRes, teamsRes, answersRes] = await Promise.all([
        sb.from("quiz_state").select("*").eq("id", cfg.quizId).single(),
        sb.from("quiz_teams").select("*").order("sort_order", { ascending: true }),
        sb.from("quiz_answers").select("*")
      ]);

      if (stateRes.error) throw stateRes.error;
      if (teamsRes.error) throw teamsRes.error;
      if (answersRes.error) throw answersRes.error;

      const scores = {};
      const teams = teamsRes.data.map((t) => {
        scores[t.id] = t.score || 0;
        return {
          id: t.id,
          name: t.name,
          emoji: t.emoji,
          color: t.color,
          joined: t.joined
        };
      });

      const answers = {};
      answersRes.data.forEach((row) => {
        if (!answers[row.question_id]) answers[row.question_id] = {};
        answers[row.question_id][row.team_id] = {
          value: row.answer,
          awardedPoints: row.awarded_points === null ? undefined : row.awarded_points,
          submittedAt: row.submitted_at
        };
      });

      return {
        phase: stateRes.data.phase,
        questionIndex: stateRes.data.question_index,
        teams,
        scores,
        answers,
        updatedAt: Date.now()
      };
    },

    async fetchTeamSecrets() {
      if (!sb) return {};
      const { data, error } = await sb.from("quiz_team_secrets").select("team_id, token");
      if (error) return {};
      const map = {};
      data.forEach((row) => {
        map[row.team_id] = row.token;
      });
      return map;
    },

    subscribe(onChange, onBroadcast) {
      if (!sb) return null;
      const ch = sb
        .channel("nye2027-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "quiz_state" }, onChange)
        .on("postgres_changes", { event: "*", schema: "public", table: "quiz_teams" }, onChange)
        .on("postgres_changes", { event: "*", schema: "public", table: "quiz_answers" }, onChange);
      if (onBroadcast) {
        ch.on("broadcast", { event: "START_CONSONANT_TIMER" }, (payload) => onBroadcast(payload.payload));
      }
      this.liveChannel = ch.subscribe();
      return this.liveChannel;
    },

    broadcastConsonantTimer(questionId, seconds) {
      if (!this.liveChannel) return;
      this.liveChannel.send({
        type: "broadcast",
        event: "START_CONSONANT_TIMER",
        payload: { questionId, seconds }
      });
    },

    async updateQuizState(phase, questionIndex) {
      const { error } = await sb
        .from("quiz_state")
        .update({ phase, question_index: questionIndex, updated_at: new Date().toISOString() })
        .eq("id", cfg.quizId);
      if (error) throw error;
    },

    async awardPoints(questionId, teamId, newPoints, newTotalScore, fallbackValue) {
      const { error: ansErr } = await sb.from("quiz_answers").upsert(
        {
          question_id: questionId,
          team_id: teamId,
          answer: fallbackValue !== undefined ? fallbackValue : "(No answer)",
          awarded_points: newPoints
        },
        { onConflict: "question_id,team_id" }
      );
      if (ansErr) throw ansErr;

      const { error: teamErr } = await sb
        .from("quiz_teams")
        .update({ score: newTotalScore })
        .eq("id", teamId);
      if (teamErr) throw teamErr;
    },

    async resetQuiz() {
      const { error: delErr } = await sb
        .from("quiz_answers")
        .delete()
        .neq("question_id", "__never__");
      if (delErr) throw delErr;

      const { error: teamErr } = await sb
        .from("quiz_teams")
        .update({ score: 0, joined: false })
        .neq("id", "__never__");
      if (teamErr) throw teamErr;

      await this.updateQuizState("lobby", 0);
    },

    async addTeam(team, token) {
      const { error: teamErr } = await sb.from("quiz_teams").insert({
        id: team.id,
        name: team.name,
        emoji: team.emoji,
        color: team.color,
        joined: false,
        score: 0,
        sort_order: team.sortOrder || 99
      });
      if (teamErr) throw teamErr;

      const { error: secretErr } = await sb.from("quiz_team_secrets").insert({
        team_id: team.id,
        token
      });
      if (secretErr) throw secretErr;
    },

    async removeTeam(teamId) {
      const { error } = await sb.from("quiz_teams").delete().eq("id", teamId);
      if (error) throw error;
    },

    async joinTeam(teamId, token) {
      const { data, error } = await sb.rpc("join_team", {
        p_team_id: teamId,
        p_token: token
      });
      if (error) throw error;
      return Boolean(data);
    },

    async submitAnswer(teamId, token, questionId, value) {
      const { data, error } = await sb.rpc("submit_team_answer", {
        p_team_id: teamId,
        p_token: token,
        p_question_id: questionId,
        p_answer: value
      });
      if (error) throw error;
      return Boolean(data);
    },

    async listAudioClips() {
      if (!sb) return [];
      const { data, error } = await sb.storage.from(cfg.audioBucket).list("", { limit: 200 });
      if (error || !data) return [];
      return data.map((f) => f.name);
    },

    async getSignedAudioUrl(filename) {
      if (!sb || !filename) return null;
      const key = filename.toLowerCase();
      if (this.signedUrlCache.has(key)) return this.signedUrlCache.get(key);

      const { data, error } = await sb.storage
        .from(cfg.audioBucket)
        .createSignedUrl(filename, 3600);

      if (error || !data?.signedUrl) return null;
      this.signedUrlCache.set(key, data.signedUrl);
      return data.signedUrl;
    }
  };

  window.quizBackend = backend;
})();
