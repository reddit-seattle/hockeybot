import { SlashCommandBuilder } from "discord.js";
import { Command } from "../../models/Command";
import { API } from "../../service/PWHL/API";
import { PWHLStandingsEmbedBuilder } from "../../utils/PWHLEmbedFormatters";
import { Logger } from "../../utils/Logger";
import { PWHLConferences } from "../../service/PWHL/models/StandingsResponse";

const enum SubCommands {
	CONFERENCE = "conference",
	ALL = "all",
}
const ConferenceOption: string = "conference";

export const GetStandings: Command = {
	name: "pwhl-standings",
	description: "Get PWHL Standings",
	slashCommandDescription: new SlashCommandBuilder()
		.addSubcommand((s) =>
			s
				.setName(SubCommands.CONFERENCE)
				.setDescription("Conference standings")
				.addStringOption((o) =>
					o
						.setName(ConferenceOption)
						.setDescription(ConferenceOption)
						.addChoices([
							{ name: "east", value: PWHLConferences.EAST },
							{ name: "west", value: PWHLConferences.WEST },
						])
						.setRequired(true),
				),
		)
		.addSubcommand((s) => s.setName(SubCommands.ALL).setDescription("Standings")),
	executeSlashCommand: async (interaction) => {
		await interaction.deferReply();
		try {
			const standings = await API.Standings.GetStandings();
			if (!standings || standings.length === 0) {
				await interaction.followUp("No standings data available");
				return;
			}
			let sortedStandings = standings.sort((a, b) => (a.overall_rank || 0) - (b.overall_rank || 0));
			let title = "Standings";
			// conference?
			if (interaction.options.getSubcommand() == SubCommands.CONFERENCE) {
				const conferenceChoice = await interaction.options.getString(ConferenceOption, true);
				sortedStandings = sortedStandings.filter((s) => s.conference_name == conferenceChoice);
				// PWHL Eastern Conference Standings
				title = `${conferenceChoice} ${title}`;
			}
			await interaction.followUp({
				embeds: [await PWHLStandingsEmbedBuilder(sortedStandings, title)],
			});
		} catch (error) {
			await interaction.followUp(`Error fetching / building standings.`);
			Logger.error("[PWHL] Error fetching / building standings:", error);
		}
	},
};
