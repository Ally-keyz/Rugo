import {
  Controller, Post, Get, Patch, Param, Body,
  UploadedFile, UseInterceptors, BadRequestException, Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags, ApiOperation, ApiResponse, ApiBearerAuth,
  ApiConsumes, ApiBody, ApiParam, ApiQuery,
} from '@nestjs/swagger';
import { SellersService } from './sellers.service';
import { ApplySellerDto } from './dto/apply-seller.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { singleImageOptions } from '../config/multer.config';

@ApiTags('Seller')
@ApiBearerAuth('JWT-auth')
@Controller()
export class SellersController {
  constructor(private sellersService: SellersService) {}

  @Post('seller/apply')
  @UseInterceptors(FileInterceptor('profilePicture', singleImageOptions))
  @ApiOperation({
    summary: 'Apply to become a seller',
    description:
      'Submit a seller application with your Rwanda National ID (16 digits), phone, and a profile picture. ' +
      'An admin will review and approve/reject via WhatsApp notification.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['nationalIdNumber', 'phone', 'profilePicture'],
      properties: {
        nationalIdNumber: { type: 'string', example: '1199880012345678', description: '16-digit Rwanda National ID' },
        phone: { type: 'string', example: '0788123456' },
        profilePicture: { type: 'string', format: 'binary', description: 'Profile photo (JPEG/PNG/WebP, max 5MB)' },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Application submitted, pending admin review' })
  @ApiResponse({ status: 409, description: 'Application already exists' })
  @ApiResponse({ status: 400, description: 'Invalid National ID or missing profile picture' })
  async apply(
    @CurrentUser() user: any,
    @Body() dto: ApplySellerDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'Profile picture is required for seller application.',
          rw: 'Ifoto y\'umwirondoro irakenewe mu gusaba ubuguzi.',
        },
      });
    }
    return this.sellersService.apply(
      user._id.toString(),
      dto.nationalIdNumber,
      dto.phone,
      file.buffer,
      file.mimetype,
    );
  }

  @Get('seller/my-application')
  @ApiOperation({ summary: 'Check my seller application status' })
  @ApiResponse({ status: 200, description: 'Application details with current status (pending/approved/rejected)' })
  @ApiResponse({ status: 404, description: 'No application found for this account' })
  getMyApplication(@CurrentUser() user: any) {
    return this.sellersService.getMyApplication(user._id.toString());
  }

  @Get('admin/sellers')
  @Roles('admin')
  @ApiTags('Admin')
  @ApiOperation({ summary: '[Admin] List all seller applications', description: 'Filter by status: pending, approved, or rejected.' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'approved', 'rejected'], description: 'Filter by status' })
  @ApiResponse({ status: 200, description: 'List of applications with user details' })
  getAllApplications(@Query('status') status?: string) {
    return this.sellersService.getAllApplications(status);
  }

  @Patch('admin/sellers/:id/approve')
  @Roles('admin')
  @ApiTags('Admin')
  @ApiOperation({
    summary: '[Admin] Approve a seller application',
    description: 'Sets user role to "seller", isVerifiedSeller to true, and sends WhatsApp notification.',
  })
  @ApiParam({ name: 'id', description: 'Seller application MongoDB ObjectId' })
  @ApiResponse({ status: 200, description: 'Seller approved; WhatsApp notification sent' })
  @ApiResponse({ status: 404, description: 'Application not found' })
  approve(@Param('id') id: string, @CurrentUser() admin: any) {
    return this.sellersService.approve(id, admin._id.toString());
  }

  @Patch('admin/sellers/:id/reject')
  @Roles('admin')
  @ApiTags('Admin')
  @ApiOperation({ summary: '[Admin] Reject a seller application', description: 'Sends a WhatsApp rejection notification to the applicant.' })
  @ApiParam({ name: 'id', description: 'Seller application MongoDB ObjectId' })
  @ApiResponse({ status: 200, description: 'Application rejected' })
  reject(@Param('id') id: string, @CurrentUser() admin: any) {
    return this.sellersService.reject(id, admin._id.toString());
  }
}
