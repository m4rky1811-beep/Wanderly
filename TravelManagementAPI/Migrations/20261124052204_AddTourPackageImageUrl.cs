using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace codespaces_blank.Migrations
{
    /// <inheritdoc />
    public partial class AddTourPackageImageUrl : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ImageUrl",
                table: "TourPackages",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ImageUrl",
                table: "TourPackages");
        }
    }
}
