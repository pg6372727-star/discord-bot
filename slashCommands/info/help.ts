import { SlashCommandBuilder, EmbedBuilder, ChatInputCommandInteraction } from 'discord.js';
import { BRAND_NAME, getEmoji } from '../../utils/branding';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription("Returns bot's information"),

    async execute(interaction: ChatInputCommandInteraction) {
        const client = interaction.client;
        const avatar = client.user.displayAvatarURL({ extension: 'png', size: 256 });

        const embed = new EmbedBuilder()
            .setAuthor({ name: BRAND_NAME, iconURL: avatar })
            .setThumbnail(avatar)
            .setColor(0xD4AF37)
            .setDescription(`Hi, I'm **${BRAND_NAME}**!`)
            .addFields(
                { name: `${getEmoji('info')} Created At`, value: `<t:${Math.floor(client.user.createdTimestamp / 1000)}:F> (<t:${Math.floor(client.user.createdTimestamp / 1000)}:R>)`, inline: false },
                { name: `${getEmoji('star')} See all commands`, value: 'Use `/commands` for the full categorized command list.', inline: false },
                { name: `${getEmoji('settings')} Bot stats & features`, value: 'Use `/botstats` for performance stats and a feature overview.', inline: false },
                { name: `${getEmoji('check')} Invite the bot`, value: 'Use `/link` to add the bot to another server.', inline: false }
            )
            .setFooter({ text: `Requested by ${interaction.user.tag} • ${BRAND_NAME}`, iconURL: interaction.user.displayAvatarURL({ extension: 'png', size: 128 }) })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};
