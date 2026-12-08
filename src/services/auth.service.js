const userRepository = require('../repositories/user.repository');

function me(ctx) {
  return {
    id: ctx.user.id,
    username: ctx.user.username,
    displayName: ctx.user.display_name,
    phone: ctx.user.phone,
    email: ctx.user.email,
    identityVerified: Boolean(ctx.user.identity_verified),
    roles: ctx.roles,
    dataScopes: ctx.dataScopes,
    student: ctx.student
      ? {
          id: ctx.student.id,
          studentNo: ctx.student.student_no,
          name: ctx.student.name,
          collegeCode: ctx.student.college_code,
          majorCode: ctx.student.major_code,
          grade: ctx.student.grade,
          className: ctx.student.class_name,
          enrollmentStatus: ctx.student.enrollment_status
        }
      : null
  };
}

module.exports = { me };
