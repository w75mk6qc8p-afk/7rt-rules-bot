const fs = require('fs');
const path = require('path');
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  EmbedBuilder,
  MessageFlags,
} = require('discord.js');

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID || '';
const BANNER_URL =
  process.env.BANNER_URL ||
  'https://cdn.imagetourls.com/uploads/tyImg/16zExOsVE.jpg';
const LIGHT_BLUE = 0x65C7FF;

if (!TOKEN || !CLIENT_ID) {
  console.error('Missing DISCORD_TOKEN or CLIENT_ID');
  process.exit(1);
}

const rulesData = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'rules.json'), 'utf8')
);

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

function splitTextForEmbeds(text, maxLen = 3800) {
  const parts = [];
  let current = '';

  for (const line of text.split('\n')) {
    const candidate = current ? `${current}\n${line}` : line;
    if (candidate.length > maxLen) {
      if (current) parts.push(current);
      current = line.slice(0, maxLen);
    } else {
      current = candidate;
    }
  }

  if (current) parts.push(current);
  return parts.length ? parts : [''];
}

function buildRulesMenu() {
  const options = Object.entries(rulesData).slice(0, 25).map(([value, item]) => ({
    label: item.label.slice(0, 100),
    description: (item.description || 'انقر لعرض تفاصيل القاعدة').slice(0, 100),
    value,
  }));

  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('rules_select_menu')
      .setPlaceholder('اختر قاعدة لعرضها')
      .addOptions(options)
  );
}

async function registerCommands() {
  const commands = [
    new SlashCommandBuilder()
      .setName('rules-panel')
      .setDescription('إرسال لوحة القوانين التفاعلية')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  ].map(c => c.toJSON());

  const rest = new REST({ version: '10' }).setToken(TOKEN);
  if (GUILD_ID) {
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
  } else {
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
  }
}

client.once('clientReady', async () => {
  console.log(`Rules bot logged in as ${client.user.tag}`);
  await registerCommands().catch(console.error);
});

client.on('interactionCreate', async interaction => {
  if (interaction.isChatInputCommand() && interaction.commandName === 'rules-panel') {
    const embed = new EmbedBuilder()
      .setColor(LIGHT_BLUE)
      .setTitle('Hrt City CFW')
      .setDescription('قوانين سيرفر حرت سيتي، الرجاء قراءة جميع القوانين لعدم التعرض للعقوبات')
      .setImage(BANNER_URL)
      .setFooter({ text: 'Hrt City CFW © 2026 — ALL RIGHTS RESERVED.' });

    return interaction.reply({
      embeds: [embed],
      components: [buildRulesMenu()],
    });
  }

  if (interaction.isStringSelectMenu() && interaction.customId === 'rules_select_menu') {
    const key = interaction.values[0];
    const rule = rulesData[key];
    if (!rule) {
      return interaction.reply({ content: 'القاعدة غير موجودة.', flags: MessageFlags.Ephemeral });
    }

    const chunks = splitTextForEmbeds(rule.content);
    const embeds = chunks.slice(0, 10).map((chunk, idx) => {
      const embed = new EmbedBuilder()
        .setColor(LIGHT_BLUE)
        .setTitle(chunks.length > 1 ? `${rule.title} (${idx + 1}/${chunks.length})` : rule.title)
        .setDescription(chunk);
      if (idx === chunks.length - 1) embed.setTimestamp();
      return embed;
    });

    return interaction.reply({
      embeds,
      flags: MessageFlags.Ephemeral,
    });
  }
});

client.login(TOKEN);
