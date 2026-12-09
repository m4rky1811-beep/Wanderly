using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace codespaces_blank.Migrations
{
    /// <inheritdoc />
    public partial class AddTourPackageIsDeleted : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "TourPackages",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "TourPackages");
        }
    }
}
