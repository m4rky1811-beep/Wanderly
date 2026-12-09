using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace codespaces_blank.Migrations
{
    /// <inheritdoc />
    public partial class AddUniqueNormalizedEmail : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "IF EXISTS (SELECT 1 FROM [Users] WHERE LEN(LTRIM(RTRIM([Email]))) > 256) " +
                "THROW 51000, 'Cannot enforce unique user emails: an email exceeds 256 characters.', 1; " +
                "IF EXISTS (SELECT CONVERT(nvarchar(256), UPPER(LTRIM(RTRIM([Email])))) AS [EmailKey] " +
                "FROM [Users] GROUP BY CONVERT(nvarchar(256), UPPER(LTRIM(RTRIM([Email])))) " +
                "HAVING COUNT(*) > 1) " +
                "THROW 51001, 'Cannot enforce unique user emails: duplicate email addresses already exist.', 1;");

            migrationBuilder.AlterColumn<string>(
                name: "Email",
                table: "Users",
                type: "nvarchar(256)",
                maxLength: 256,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AddColumn<string>(
                name: "NormalizedEmail",
                table: "Users",
                type: "nvarchar(256)",
                maxLength: 256,
                nullable: true);

            migrationBuilder.Sql(
                "UPDATE [Users] SET [NormalizedEmail] = UPPER(LTRIM(RTRIM([Email])));");

            migrationBuilder.AlterColumn<string>(
                name: "NormalizedEmail",
                table: "Users",
                type: "nvarchar(256)",
                maxLength: 256,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(256)",
                oldMaxLength: 256,
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Users_NormalizedEmail",
                table: "Users",
                column: "NormalizedEmail",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Users_NormalizedEmail",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "NormalizedEmail",
                table: "Users");

            migrationBuilder.AlterColumn<string>(
                name: "Email",
                table: "Users",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(256)",
                oldMaxLength: 256);
        }
    }
}
